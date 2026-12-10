import { NextResponse } from "next/server";
import Stripe from "stripe";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { sincronizarVagas, vagasOcupadas } from "@/lib/vagas";
import { configModalidade, lerModalidade } from "@/lib/modalidades";
import { presenciaisOcupadas } from "@/lib/modalidadesVagas";
import {
  findOrCreateCustomer,
  createPayment,
  getPixQrCode,
  cancelAsaasPayment,
  updateCustomerAddress,
} from "@/lib/asaas";
import { maxParcelas } from "@/lib/parcelamento";
import { LIVE_DICI_SLUG } from "@/lib/live-dici-promo";
import { createPasswordResetToken } from "@/lib/tokens";
import { sendSetPasswordEmail } from "@/lib/email";
import { sendAfterResponse } from "@/lib/emailBackground";
import { APP_URL } from "@/lib/appUrl";
import { saldoDePontos, PONTOS_POR_PCT, TETO_PCT } from "@/lib/pontos";

export async function POST(req: Request) {
  const session = await auth();
  const {
    courseSlug, method, couponCode, installments, whatsapp, cpf, name, email,
    gaClientId, gaSessionId, gclid, fbp, fbc, utmSource, utmMedium, utmCampaign, endereco, modalidade: modalidadeBruta,
    usarPontosPct,
  } = await req.json();

  // Desconto pago com pontos de Conquistas (lib/pontos.ts): em % inteiros, até o teto.
  const pontosPctPedido = Number.isInteger(usarPontosPct) ? Math.max(0, Math.min(TETO_PCT, usarPontosPct as number)) : 0;
  if (pontosPctPedido > 0 && couponCode) {
    return NextResponse.json({ error: "Use o cupom ou os pontos de Conquistas, não os dois juntos." }, { status: 400 });
  }
  if (pontosPctPedido > 0 && !session) {
    return NextResponse.json({ error: "Entre na sua conta para usar os pontos." }, { status: 401 });
  }

  // Cursos que perguntam presencial ou online (lib/modalidades.ts).
  const cfgModalidade = typeof courseSlug === "string" ? configModalidade(courseSlug) : null;
  const modalidade = cfgModalidade ? lerModalidade(modalidadeBruta) : null;
  if (cfgModalidade && !modalidade) {
    return NextResponse.json({ error: "Escolha se vai participar presencialmente ou online." }, { status: 400 });
  }

  // Endereço de quem paga: o Asaas exige endereço completo com CEP para emitir a nota fiscal.
  const texto = (v: unknown, max = 120) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const addr = {
    postalCode: texto(endereco?.cep).replace(/\D/g, ""),
    address: texto(endereco?.rua),
    addressNumber: texto(endereco?.numero, 20),
    complement: texto(endereco?.complemento),
    province: texto(endereco?.bairro),
  };
  if (method === "pix" || method === "boleto" || method === "parcelado") {
    if (addr.postalCode.length !== 8 || !addr.address || !addr.addressNumber || !addr.province) {
      return NextResponse.json({ error: "Preencha o endereço completo com CEP (usado na nota fiscal)." }, { status: 400 });
    }
  }

  // ── Resolve o comprador: sessão logada, ou checkout como convidado (só habilitado
  // para o curso da live, pra não afetar o checkout dos demais cursos) ────────────
  let userId: string;
  let userEmail: string;
  let userName: string;
  let isNewGuestUser = false;

  if (session) {
    userId = session.user.id;
    userEmail = session.user.email ?? "";
    userName = session.user.name ?? "";
  } else if (courseSlug === LIVE_DICI_SLUG) {
    if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "E-mail inválido." }, { status: 400 });
    }
    if (typeof name !== "string" || name.trim().length < 2) {
      return NextResponse.json({ error: "Nome completo é obrigatório." }, { status: 400 });
    }
    let user = await prisma.user.findUnique({ where: { email }, select: { id: true, name: true } });
    if (!user) {
      user = await prisma.user.create({ data: { name: name.trim(), email }, select: { id: true, name: true } });
      isNewGuestUser = true;
    }
    userId = user.id;
    userEmail = email;
    userName = user.name ?? name.trim();
  } else {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  // Salva WhatsApp e CPF no perfil do usuário se fornecidos
  const profileUpdates: Record<string, string> = {};
  if (whatsapp && typeof whatsapp === "string" && whatsapp.trim()) profileUpdates.phone = whatsapp.trim();
  if (cpf && typeof cpf === "string" && cpf.trim()) profileUpdates.taxId = cpf.replace(/\D/g, "");
  if (addr.postalCode.length === 8 && addr.address && addr.addressNumber && addr.province) {
    Object.assign(profileUpdates, {
      postalCode: addr.postalCode,
      address: addr.address,
      addressNumber: addr.addressNumber,
      addressComplement: addr.complement,
      province: addr.province,
    });
  }
  if (Object.keys(profileUpdates).length > 0) {
    try {
      await prisma.user.update({ where: { id: userId }, data: profileUpdates });
    } catch {
      // Coluna taxId pode ainda não existir se a migração não foi rodada
      if (profileUpdates.phone) {
        await prisma.user.update({ where: { id: userId }, data: { phone: profileUpdates.phone } });
      }
    }
  }

  // Validate coupon
  let discountPct = 0;
  let discountFlat = 0;
  let appliedCoupon: { id: string; discountPct: number | null; discountFlat: unknown; maxUses: number | null; usesCount: number; courseId: string | null } | null = null;
  if (couponCode) {
    // Normaliza igual à caixa do cupom (/api/coupons/validate). Sem isso, um
    // código digitado em minúscula ou com espaço era aceito na tela, mostrava o
    // desconto e não casava aqui — e o aluno acabava pagando o valor cheio.
    const normalized = String(couponCode).trim().toUpperCase();
    const coupon = await prisma.coupon.findFirst({
      where: { code: normalized, active: true },
    });

    // Nunca cobrar mais do que foi mostrado: se o cupom não valer no momento da
    // cobrança, avisamos em vez de seguir silenciosamente sem desconto.
    if (!coupon) {
      return NextResponse.json({ error: "Cupom inválido ou não está mais ativo." }, { status: 400 });
    }
    if (coupon.expiresAt && coupon.expiresAt <= new Date()) {
      return NextResponse.json({ error: "Este cupom expirou." }, { status: 400 });
    }
    if (coupon.maxUses !== null && coupon.usesCount >= coupon.maxUses) {
      return NextResponse.json({ error: "Cupom atingiu o limite de usos." }, { status: 400 });
    }

    if (coupon.discountPct) discountPct = coupon.discountPct;
    if (coupon.discountFlat) discountFlat = Number(coupon.discountFlat);
    appliedCoupon = coupon;
  }

  // Find course + reserve seat atomically
  // eslint-disable-next-line prefer-const
  let dbCourse!: { id: string; title: string; price: number; hours: number };
  // eslint-disable-next-line prefer-const
  let enrollment!: { id: string };
  let finalPrice!: number;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const c = await tx.course.findFirst({
        where: { slug: courseSlug, status: "PUBLISHED" },
        select: { id: true, title: true, price: true, hours: true, totalSeats: true, reservedSeats: true },
      });
      if (!c) throw Object.assign(new Error("Curso não cadastrado no banco."), { status: 404 });
      if (appliedCoupon?.courseId && appliedCoupon.courseId !== c.id)
        throw Object.assign(new Error("Este cupom não vale para este curso."), { status: 400 });

      // Vaga pela contagem real; a matrícula da própria pessoa (nova tentativa) não conta
      if (c.totalSeats !== null) {
        const available = c.totalSeats - (await vagasOcupadas(tx, c.id, { userId }));
        if (available <= 0)
          throw Object.assign(new Error("Não há vagas disponíveis para este curso."), { status: 409 });
      }

      if (cfgModalidade && modalidade === "PRESENCIAL") {
        const ocupadas = await presenciaisOcupadas(tx, c.id, { userId });
        if (ocupadas >= cfgModalidade.vagasPresenciais)
          throw Object.assign(
            new Error("As vagas presenciais esgotaram. Você ainda pode participar online, ao vivo pelo Google Meet."),
            { status: 409 },
          );
      }

      const existing = await tx.enrollment.findUnique({
        where: { userId_courseId: { userId, courseId: c.id } },
        select: { id: true, status: true },
      });
      if (existing?.status === "ACTIVE" || existing?.status === "COMPLETED")
        throw Object.assign(new Error("Você já está matriculado neste curso."), { status: 409 });

      const enr = existing
        ? await tx.enrollment.update({ where: { id: existing.id }, data: { status: "PENDING", ...(modalidade ? { modalidade } : {}) } })
        : await tx.enrollment.create({
            // UTM só é gravada na criação: se a pessoa tentar o checkout de
            // novo depois, a matrícula já existente mantém a campanha da
            // primeira vez, não a de uma tentativa posterior.
            data: {
              userId, courseId: c.id, status: "PENDING",
              utmSource: typeof utmSource === "string" ? utmSource : null,
              utmMedium: typeof utmMedium === "string" ? utmMedium : null,
              utmCampaign: typeof utmCampaign === "string" ? utmCampaign : null,
              modalidade,
            },
          });

      await sincronizarVagas(tx, c.id);
      return { course: c, enrollment: enr };
    });

    dbCourse   = { ...result.course, price: Number(result.course.price) };
    enrollment = result.enrollment;
    finalPrice = Math.round((dbCourse.price * (1 - discountPct / 100) - discountFlat) * 100) / 100;
    if (finalPrice < 0) finalPrice = 0;
  } catch (err: unknown) {
    const e = err as Error & { status?: number };
    return NextResponse.json({ error: e.message }, { status: e.status ?? 500 });
  }

  // Pontos: o saldo é conferido aqui, na hora da cobrança. Nunca cobrar mais do
  // que a tela mostrou: se o saldo não cobre mais o desconto escolhido, avisa.
  let pontosUsados = 0;
  if (pontosPctPedido > 0) {
    const { pctDisponivel } = await saldoDePontos(userId, { ignorarMatricula: enrollment.id });
    if (pctDisponivel < pontosPctPedido) {
      return NextResponse.json(
        { error: `Seu saldo de pontos agora cobre até ${pctDisponivel}% de desconto. Atualize a página e tente de novo.` },
        { status: 409 },
      );
    }
    pontosUsados = pontosPctPedido * PONTOS_POR_PCT;
    finalPrice = Math.round(dbCourse.price * (1 - pontosPctPedido / 100) * 100) / 100;
  }

  // Destino pós-pagamento: aluno logado vai direto pro curso; convidado precisa
  // antes criar a senha de acesso (e-mail disparado logo abaixo).
  const successUrl = session
    ? `${APP_URL}/dashboard/cursos/${courseSlug}?sucesso=1`
    : `${APP_URL}/entrar?callbackUrl=/dashboard/cursos/${courseSlug}&sucesso=1`;

  // Convidado novo: dispara e-mail para criar senha de acesso (não bloqueia a resposta).
  // É o único caminho de primeiro acesso desse aluno — se falhar, precisa aparecer no Sentry.
  if (isNewGuestUser) {
    sendAfterResponse("criar senha de acesso", userEmail, async () => {
      // 7 dias: é o primeiro acesso de quem acabou de comprar e pode só abrir o
      // e-mail no dia seguinte. Com 1 hora, o link chegava morto na prática.
      const token = await createPasswordResetToken(userEmail, 24 * 7);
      return sendSetPasswordEmail({
        to: userEmail,
        userName,
        courseName: dbCourse.title,
        token,
        expiresLabel: "7 dias",
      });
    });
  }

  // ── Cupom 100% — matrícula gratuita imediata ─────────────────────────────
  // Só quando o preço calculado aqui no servidor é zero. Antes, quem mandasse
  // method "free" na chamada era matriculado sem pagar em qualquer curso.
  if (method === "free" && finalPrice > 0) {
    return NextResponse.json({ error: "Este curso não é gratuito. Escolha uma forma de pagamento." }, { status: 400 });
  }
  if (finalPrice === 0) {
    await prisma.$transaction([
      prisma.enrollment.update({ where: { id: enrollment.id }, data: { status: "ACTIVE" } }),
      prisma.payment.create({
        data: {
          enrollmentId: enrollment.id,
          method:       "FREE",
          status:       "PAID",
          amount:       0,
          couponId:     appliedCoupon?.id ?? null,
          pontosUsados: pontosUsados || null,
        },
      }),
      ...(appliedCoupon ? [prisma.coupon.update({ where: { id: appliedCoupon.id }, data: { usesCount: { increment: 1 } } })] : []),
      ...(appliedCoupon ? [prisma.couponUsage.create({ data: { couponId: appliedCoupon.id, courseId: dbCourse.id, userId } })] : []),
    ]);
    return NextResponse.json({ url: successUrl });
  }

  // ── Stripe: compras do exterior (sem CPF, cartão emitido fora do Brasil) ──
  if (method === "stripe") {
    if (!process.env.STRIPE_SECRET_KEY)
      return NextResponse.json({ error: "Stripe não configurado." }, { status: 503 });

    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
    const checkoutSession = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      mode: "payment",
      customer_email: userEmail || undefined,
      // Página da Stripe no idioma do navegador do aluno.
      locale: "auto",
      // Sem CPF, o endereço de cobrança (país incluído) é o que identifica quem
      // pagou, ajuda a barrar fraude e serve para a nota de exportação.
      billing_address_collection: "required",
      line_items: [
        {
          price_data: {
            currency: "brl",
            product_data: {
              name: dbCourse.title,
              description: `${dbCourse.hours}h de formação, NU.V.E.M Ensino`,
            },
            unit_amount: Math.round(finalPrice * 100),
          },
          quantity: 1,
        },
      ],
      metadata: { enrollmentId: enrollment.id, userId },
      success_url: successUrl,
      cancel_url:  `${APP_URL}/checkout/${courseSlug}?cancelado=1`,
    });

    await prisma.payment.create({
      data: {
        enrollmentId:  enrollment.id,
        method:        "STRIPE",
        status:        "PENDING",
        amount:        finalPrice,
        stripeIntentId: checkoutSession.payment_intent as string | undefined,
        couponId:      appliedCoupon?.id ?? null,
        pontosUsados:  pontosUsados || null,
      },
    });

    return NextResponse.json({ url: checkoutSession.url });
  }

  // ── Asaas (PIX / Boleto / Cartão parcelado) ──────────────────────────────
  if (method === "pix" || method === "boleto" || method === "parcelado") {
    if (!process.env.ASAAS_API_KEY)
      return NextResponse.json({ error: "Asaas não configurado. Adicione ASAAS_API_KEY nas variáveis de ambiente." }, { status: 503 });

    try {
      // Busca CPF salvo no perfil (pode ter sido atualizado acima)
      const userProfile = await prisma.user.findUnique({ where: { id: userId }, select: { taxId: true } });
      const customer = await findOrCreateCustomer(
        userEmail || "",
        userName || userEmail || "Aluno",
        userProfile?.taxId ?? undefined,
      );
      await updateCustomerAddress(customer.id, addr);

      const billingType =
        method === "pix"      ? "PIX"         :
        method === "boleto"   ? "BOLETO"       :
        /* parcelado */         "CREDIT_CARD";

      // Cancela cobranças pendentes anteriores desta matrícula antes de gerar uma nova,
      // para não acumular parcelamentos/Pix duplicados a cada nova tentativa do aluno.
      const stalePayments = await prisma.payment.findMany({
        where: { enrollmentId: enrollment.id, status: "PENDING", asaasPaymentId: { not: null } },
        select: { id: true, asaasPaymentId: true },
      });
      for (const stale of stalePayments) {
        await cancelAsaasPayment(stale.asaasPaymentId!).catch(() => {});
      }
      if (stalePayments.length > 0) {
        await prisma.payment.updateMany({
          where: { id: { in: stalePayments.map((p) => p.id) } },
          data: { status: "FAILED" },
        });
      }

      const payment = await createPayment({
        customerId:        customer.id,
        billingType,
        value:             finalPrice,
        description:       `${dbCourse.title} — NU.V.E.M Ensino`,
        externalReference: enrollment.id,
        installmentCount:  method === "parcelado" ? Math.min(Math.max(Number(installments) || 1, 1), maxParcelas(courseSlug)) : 1,
        successUrl,
      });

      const dbMethod =
        method === "pix"      ? "ASAAS_PIX"   :
        method === "boleto"   ? "ASAAS_BOLETO" :
        /* parcelado */         "ASAAS_CARD";

      await prisma.payment.create({
        data: {
          enrollmentId:  enrollment.id,
          method:        dbMethod,
          status:        "PENDING",
          amount:        finalPrice,
          asaasPaymentId: payment.id,
          couponId:      appliedCoupon?.id ?? null,
          pontosUsados:  pontosUsados || null,
          gaClientId:    typeof gaClientId === "string" ? gaClientId : null,
          gaSessionId:   typeof gaSessionId === "string" && /^\d{1,20}$/.test(gaSessionId) ? gaSessionId : null,
          gclid:         typeof gclid === "string" && gclid.length <= 300 ? gclid : null,
          fbp:           typeof fbp === "string" ? fbp : null,
          fbc:           typeof fbc === "string" ? fbc : null,
        },
      });

      // PIX: return QR code to show inline
      if (method === "pix") {
        const qr = await getPixQrCode(payment.id);
        return NextResponse.json({
          pixQrCodeImage:  qr.encodedImage,
          pixCopyPaste:    qr.payload,
          pixExpiration:   qr.expirationDate,
        });
      }

      // Boleto / Parcelado: redirect to Asaas hosted page
      const redirectUrl = method === "boleto"
        ? (payment.bankSlipUrl ?? payment.invoiceUrl)
        : payment.invoiceUrl;

      return NextResponse.json({ url: redirectUrl });
    } catch (err: unknown) {
      const e = err as Error;
      console.error("Asaas checkout error:", e.message);
      return NextResponse.json(
        { error: `Erro ao gerar cobrança: ${e.message}` },
        { status: 502 },
      );
    }
  }

  return NextResponse.json({ error: "Método inválido." }, { status: 400 });
}
