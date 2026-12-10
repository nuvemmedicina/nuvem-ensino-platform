import { Suspense } from "react";
import { BarChart3 } from "lucide-react";
import { CabecalhoAdmin } from "@/components/admin/CabecalhoAdmin";
import { prisma } from "@/lib/prisma";
import { RelatorioFilters } from "./RelatorioFilters";
import { getTranslations } from "next-intl/server";
import { formatPhone, toWhatsApp } from "@/lib/phone";

const methodLabel: Record<string, string> = {
  STRIPE:       "Stripe",
  ASAAS_PIX:    "PIX",
  ASAAS_BOLETO: "Boleto",
  ASAAS_CARD:   "Cartão",
  FREE:         "Gratuito",
};

const methodColor: Record<string, string> = {
  STRIPE:       "text-blue-600 bg-blue-500/10 border-blue-500/20",
  ASAAS_PIX:    "text-green-600 bg-green-500/10 border-green-500/20",
  ASAAS_BOLETO: "text-amber-600 bg-amber-500/10 border-amber-500/20",
  ASAAS_CARD:   "text-purple-600 bg-purple-500/10 border-purple-500/20",
  FREE:         "text-muted bg-border/50 border-border",
};

const payStatusLabel: Record<string, string> = {
  PAID:    "Pago",
  PENDING: "Aguardando",
  OVERDUE: "Vencido",
  REFUNDED:"Reembolsado",
};

const payStatusColor: Record<string, string> = {
  PAID:     "text-green-600 bg-green-500/10 border-green-500/20",
  PENDING:  "text-amber-600 bg-amber-500/10 border-amber-500/20",
  OVERDUE:  "text-red-600 bg-red-500/10 border-red-500/20",
  REFUNDED: "text-muted bg-border/50 border-border",
};

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ from?: string; to?: string; courseId?: string }>;
};

function toNum(v: unknown): number {
  return v === null || v === undefined ? 0 : Number(v);
}

export default async function RelatoriosPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "admin.reports" });
  const dateLocale = locale === "en" ? "en-US" : locale === "es" ? "es-ES" : "pt-BR";
  const fmtBRL  = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
  const fmtDate = new Intl.DateTimeFormat(dateLocale, { day: "2-digit", month: "2-digit", year: "numeric" });

  const { from, to, courseId } = await searchParams;

  const fromDate = from ? new Date(from + "T00:00:00") : undefined;
  const toDate   = to   ? new Date(to   + "T23:59:59") : undefined;

  const [courses, enrollments] = await Promise.all([
    prisma.course.findMany({
      where: { status: "PUBLISHED" },
      select: { id: true, title: true },
      orderBy: { title: "asc" },
    }),

    prisma.enrollment.findMany({
      where: {
        status: { in: ["ACTIVE", "COMPLETED"] },
        ...(fromDate || toDate
          ? { enrolledAt: { ...(fromDate && { gte: fromDate }), ...(toDate && { lte: toDate }) } }
          : {}),
        ...(courseId ? { courseId } : {}),
      },
      select: {
        id:         true,
        enrolledAt: true,
        status:     true,
        user:   { select: { name: true, email: true, phone: true } },
        course: { select: { title: true, price: true } },
        payments: {
          select: { id: true, method: true, status: true, amount: true, paidAt: true, couponId: true },
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
      orderBy: { enrolledAt: "desc" },
      take: 1000,
    }),
  ]);

  // Payment.couponId não tem relação navegável direta com Coupon no schema —
  // resolve os códigos à parte e monta um mapa id -> code.
  const couponIds = [...new Set(enrollments.map((e) => e.payments[0]?.couponId).filter((id): id is string => !!id))];
  const coupons = couponIds.length
    ? await prisma.coupon.findMany({ where: { id: { in: couponIds } }, select: { id: true, code: true } })
    : [];
  const couponCodeById = new Map(coupons.map((c) => [c.id, c.code]));

  // Totais — conta receita dos pagamentos PAID + valor do curso quando PENDING (compromisso)
  const totalReceita = enrollments.reduce((s, e) => {
    const pay = e.payments[0];
    return s + (pay ? toNum(pay.amount) : 0);
  }, 0);
  const totalPago = enrollments
    .filter((e) => e.payments[0]?.status === "PAID")
    .reduce((s, e) => s + toNum(e.payments[0]?.amount), 0);
  const totalInscritos = enrollments.length;

  return (
    <div>
      <CabecalhoAdmin
        titulo={t("title")}
        subtitulo={t("subtitle")}
        icone={BarChart3}
        destaques={[
          { rotulo: "inscritos", valor: totalInscritos },
          { rotulo: "receita confirmada", valor: fmtBRL.format(totalPago), tom: "ok" },
        ]}
      />

      {/* Filtros */}
      <div className="bg-surface border border-border rounded-2xl p-5 mb-6">
        <Suspense fallback={null}>
          <RelatorioFilters courses={courses} />
        </Suspense>
      </div>

      {/* KPIs: um embaixo do outro no celular, para os valores não serem cortados */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-6">
        {[
          { rotulo: "Inscritos", valor: String(totalInscritos), destaque: false },
          { rotulo: "Receita confirmada", valor: fmtBRL.format(totalPago), destaque: true },
          { rotulo: "Receita total (com pendentes)", valor: fmtBRL.format(totalReceita), destaque: false },
        ].map((k) => (
          <div
            key={k.rotulo}
            className={`rounded-2xl px-5 py-4 flex items-baseline justify-between gap-3 sm:block border ${
              k.destaque ? "bg-emerald-50 border-emerald-200" : "bg-surface border-border"
            }`}
          >
            <p className="font-sans text-xs text-muted uppercase tracking-wider sm:mb-1">{k.rotulo}</p>
            <p className={`font-sans text-xl sm:text-2xl font-semibold tabular-nums whitespace-nowrap ${k.destaque ? "text-emerald-700" : "text-foreground"}`}>
              {k.valor}
            </p>
          </div>
        ))}
      </div>

      {/* Tabela */}
      {enrollments.length === 0 ? (
        <div className="bg-surface border border-border rounded-2xl px-5 py-12 text-center">
          <p className="font-sans text-sm text-muted">{t("none")}</p>
        </div>
      ) : (
        <>
        {/* Celular: um cartão por inscrição, sem rolagem para os lados */}
        <ul className="md:hidden flex flex-col gap-3">
          {enrollments.map((enr) => {
            const pay = enr.payments[0];
            const method = pay?.method ?? "FREE";
            const payStatus = pay?.status ?? "PENDING";
            const couponCode = pay?.couponId ? (couponCodeById.get(pay.couponId) ?? null) : null;
            return (
              <li key={enr.id} className="bg-surface border border-border rounded-2xl p-4 flex flex-col gap-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-sans text-sm font-semibold text-foreground leading-tight">{enr.user.name ?? "—"}</p>
                    <p className="font-sans text-xs text-muted break-all">{enr.user.email}</p>
                    {enr.user.phone && (
                      <a
                        href={`https://wa.me/${toWhatsApp(enr.user.phone)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-sans text-xs text-primary hover:underline"
                      >
                        {formatPhone(enr.user.phone)}
                      </a>
                    )}
                  </div>
                  <p className="font-sans text-base font-semibold text-foreground tabular-nums whitespace-nowrap">
                    {fmtBRL.format(pay ? toNum(pay.amount) : 0)}
                  </p>
                </div>
                <p className="font-sans text-xs text-muted line-clamp-2">{enr.course.title}</p>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-sans text-xs text-muted mr-1">{fmtDate.format(new Date(enr.enrolledAt))}</span>
                  <span className={`font-sans text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full border ${payStatusColor[payStatus] ?? payStatusColor.PENDING}`}>
                    {payStatusLabel[payStatus] ?? payStatus}
                  </span>
                  <span className={`font-sans text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full border ${methodColor[method] ?? methodColor.FREE}`}>
                    {methodLabel[method] ?? method}
                  </span>
                  {couponCode && (
                    <span className="font-sans text-[10px] font-semibold tracking-wider px-2 py-0.5 rounded-full border border-border text-foreground">
                      {couponCode}
                    </span>
                  )}
                </div>
              </li>
            );
          })}
          <li className="flex items-center justify-between px-1 pt-1 font-sans text-sm">
            <span className="text-muted font-semibold">
              {totalInscritos === 1 ? t("totalOne", { count: 1 }) : t("totalPlural", { count: totalInscritos })}
            </span>
            <span className="font-bold text-foreground tabular-nums">{fmtBRL.format(totalPago)}</span>
          </li>
        </ul>

        <div className="hidden md:block bg-surface border border-border rounded-2xl overflow-hidden">
          {enrollments.length === 1000 && (
            <div className="px-5 py-2.5 bg-amber-500/10 border-b border-amber-500/20">
              <p className="font-sans text-xs text-amber-600">{t("limit1000")}</p>
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-background">
                  <th className="px-5 py-3 text-left font-sans text-xs font-semibold text-muted uppercase tracking-wider">Data</th>
                  <th className="px-5 py-3 text-left font-sans text-xs font-semibold text-muted uppercase tracking-wider">{t("colStudent")}</th>
                  <th className="px-5 py-3 text-left font-sans text-xs font-semibold text-muted uppercase tracking-wider hidden md:table-cell">{t("colCourse")}</th>
                  <th className="px-5 py-3 text-left font-sans text-xs font-semibold text-muted uppercase tracking-wider hidden sm:table-cell">{t("colMethod")}</th>
                  <th className="px-5 py-3 text-left font-sans text-xs font-semibold text-muted uppercase tracking-wider hidden sm:table-cell">Cupom</th>
                  <th className="px-5 py-3 text-left font-sans text-xs font-semibold text-muted uppercase tracking-wider">Status pgto</th>
                  <th className="px-5 py-3 text-right font-sans text-xs font-semibold text-muted uppercase tracking-wider">{t("colValue")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {enrollments.map((enr) => {
                  const pay = enr.payments[0];
                  const method = pay?.method ?? "FREE";
                  const payStatus = pay?.status ?? "PENDING";
                  const mc = methodColor[method] ?? methodColor.FREE;
                  const pc = payStatusColor[payStatus] ?? payStatusColor.PENDING;
                  const amount = pay ? toNum(pay.amount) : 0;
                  const couponCode = pay?.couponId ? (couponCodeById.get(pay.couponId) ?? null) : null;

                  return (
                    <tr key={enr.id} className="hover:bg-background/50 transition-colors">
                      {/* Data de inscrição */}
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span className="font-sans text-xs text-muted">
                          {fmtDate.format(new Date(enr.enrolledAt))}
                        </span>
                      </td>

                      {/* Aluno */}
                      <td className="px-5 py-3.5">
                        <p className="font-sans text-sm font-medium text-foreground leading-tight">
                          {enr.user.name ?? "—"}
                        </p>
                        <p className="font-sans text-xs text-muted">{enr.user.email}</p>
                        {/* Telefone abre direto a conversa no WhatsApp */}
                        {enr.user.phone && (
                          <a
                            href={`https://wa.me/${toWhatsApp(enr.user.phone)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-sans text-xs text-muted hover:text-primary hover:underline transition-colors"
                          >
                            {formatPhone(enr.user.phone)}
                          </a>
                        )}
                      </td>

                      {/* Curso */}
                      <td className="px-5 py-3.5 hidden md:table-cell">
                        <span className="font-sans text-sm text-foreground line-clamp-1">
                          {enr.course.title}
                        </span>
                      </td>

                      {/* Método */}
                      <td className="px-5 py-3.5 hidden sm:table-cell">
                        <span className={`font-sans text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full border ${mc}`}>
                          {methodLabel[method] ?? method}
                        </span>
                      </td>

                      {/* Cupom */}
                      <td className="px-5 py-3.5 hidden sm:table-cell">
                        {couponCode ? (
                          <span className="font-sans text-xs font-semibold text-foreground">{couponCode}</span>
                        ) : (
                          <span className="font-sans text-xs text-muted">—</span>
                        )}
                      </td>

                      {/* Status pagamento */}
                      <td className="px-5 py-3.5">
                        <span className={`font-sans text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full border ${pc}`}>
                          {payStatusLabel[payStatus] ?? payStatus}
                        </span>
                      </td>

                      {/* Valor */}
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <span className="font-sans text-sm font-semibold text-foreground">
                          {fmtBRL.format(amount)}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>

              <tfoot>
                <tr className="border-t-2 border-border bg-background">
                  <td colSpan={6} className="px-5 py-3 font-sans text-sm font-semibold text-muted">
                    {totalInscritos === 1 ? t("totalOne", { count: 1 }) : t("totalPlural", { count: totalInscritos })}
                  </td>
                  <td className="px-5 py-3 text-right font-sans text-sm font-bold text-foreground">
                    {fmtBRL.format(totalPago)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
        </>
      )}
    </div>
  );
}
