import { prisma } from "@/lib/prisma";
import { XP } from "@/lib/gamification";

/**
 * Pontos com data: a base do saldo de desconto e do ranking semanal.
 *
 * A pontuação total do aluno (nível, medalhas) continua em lib/gamification.ts
 * e não muda. Aqui cada ponto ganha uma data, para saber quais ainda valem
 * (validade de 12 meses), quais entram na semana do ranking e quanto o
 * flashcard rende por dia. Regras aprovadas pela Dra. Vera em 10/12/2026.
 */

/** 50 pontos = 1% de desconto. */
export const PONTOS_POR_PCT = 50;
/** Desconto máximo pago com pontos. */
export const TETO_PCT = 30;
/** Flashcards (sessões + cards) rendem no máximo isto por dia no saldo e no ranking. */
export const LIMITE_FLASHCARD_DIA = 50;
/** Pontos valem por 12 meses a partir do dia em que foram ganhos. */
export const VALIDADE_DIAS = 365;
/** Cobrança pendente segura os pontos por este tempo; depois, eles voltam ao saldo. */
export const RESERVA_PENDENTE_DIAS = 7;

const DIA_MS = 24 * 60 * 60 * 1000;
const TZ = "America/Sao_Paulo";
const diaBR = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(d);

export type EventoPontos = { userId: string; data: Date; pontos: number };

/**
 * Pontos datados de cada aluno, já com o limite diário dos flashcards.
 * `desde` só corta o resultado: provas e treinos precisam do histórico
 * inteiro para saber qual foi a primeira aprovação.
 */
export async function eventosDePontos(userIds: string[], desde?: Date): Promise<EventoPontos[]> {
  if (userIds.length === 0) return [];
  const aPartir = desde ? { gte: desde } : undefined;

  const [aulas, sessoes, tentativas, certificados, treinos] = await Promise.all([
    prisma.progress.findMany({
      where: { completed: true, enrollment: { userId: { in: userIds } }, ...(aPartir ? { updatedAt: aPartir } : {}) },
      select: { completedAt: true, updatedAt: true, enrollment: { select: { userId: true } } },
    }),
    prisma.flashcardStudySession.findMany({
      where: { userId: { in: userIds }, finishedAt: aPartir ?? { not: null } },
      select: { userId: true, finishedAt: true, cardsReviewed: true },
    }),
    prisma.moduleQuizAttempt.findMany({
      where: { userId: { in: userIds } },
      orderBy: { createdAt: "asc" },
      select: { userId: true, quizId: true, score: true, total: true, passed: true, createdAt: true },
    }),
    prisma.certificate.findMany({
      where: { userId: { in: userIds }, ...(aPartir ? { issueDate: aPartir } : {}) },
      select: { userId: true, issueDate: true },
    }),
    prisma.moduleQuizPractice.findMany({
      where: { userId: { in: userIds }, correct: true },
      orderBy: { createdAt: "asc" },
      distinct: ["userId", "questionId"],
      select: { userId: true, createdAt: true },
    }),
  ]);

  const eventos: EventoPontos[] = [];

  for (const a of aulas) eventos.push({ userId: a.enrollment.userId, data: a.completedAt ?? a.updatedAt, pontos: XP.lesson });
  for (const c of certificados) eventos.push({ userId: c.userId, data: c.issueDate, pontos: XP.certificate });
  for (const t of treinos) eventos.push({ userId: t.userId, data: t.createdAt, pontos: XP.practiceQuestion });

  // Provas: a aprovação conta na data da primeira tentativa aprovada.
  const porProva = new Map<string, typeof tentativas>();
  for (const t of tentativas) {
    const k = `${t.userId}|${t.quizId}`;
    const lista = porProva.get(k) ?? [];
    lista.push(t);
    porProva.set(k, lista);
  }
  for (const lista of porProva.values()) {
    const i = lista.findIndex((t) => t.passed);
    if (i === -1) continue;
    const { userId, createdAt } = lista[i];
    eventos.push({ userId, data: createdAt, pontos: XP.quizPassed + (i === 0 ? XP.firstTryBonus : 0) });
    const perfeita = lista.find((t) => t.passed && t.total > 0 && t.score === t.total);
    if (perfeita) eventos.push({ userId, data: perfeita.createdAt, pontos: XP.perfectBonus });
  }

  // Flashcards: somados por dia e limitados, para não virar fábrica de desconto.
  const flashPorDia = new Map<string, { userId: string; data: Date; pontos: number }>();
  for (const s of sessoes) {
    const k = `${s.userId}|${diaBR(s.finishedAt!)}`;
    const atual = flashPorDia.get(k) ?? { userId: s.userId, data: s.finishedAt!, pontos: 0 };
    atual.pontos += XP.flashcardSession + s.cardsReviewed * XP.flashcardCard;
    flashPorDia.set(k, atual);
  }
  for (const f of flashPorDia.values()) eventos.push({ ...f, pontos: Math.min(f.pontos, LIMITE_FLASHCARD_DIA) });

  return desde ? eventos.filter((e) => e.data >= desde) : eventos;
}

export type Gasto = { data: Date; pontos: number };

/**
 * Saldo pelo critério "primeiro que entra, primeiro que sai": cada uso gasta
 * os pontos mais antigos ainda válidos naquela data, e o que sobra vence
 * 12 meses depois de ganho. Função pura, para testar sem banco.
 */
export function calcularSaldo(ganhos: { data: Date; pontos: number }[], gastos: Gasto[], agora = new Date()) {
  const lotes = [...ganhos].sort((a, b) => +a.data - +b.data).map((g) => ({ ...g }));
  for (const gasto of [...gastos].sort((a, b) => +a.data - +b.data)) {
    let falta = gasto.pontos;
    const limite = +gasto.data - VALIDADE_DIAS * DIA_MS;
    for (const lote of lotes) {
      if (falta <= 0) break;
      if (lote.pontos <= 0 || +lote.data < limite || lote.data > gasto.data) continue;
      const usa = Math.min(lote.pontos, falta);
      lote.pontos -= usa;
      falta -= usa;
    }
  }
  const corte = +agora - VALIDADE_DIAS * DIA_MS;
  const validos = lotes.filter((l) => +l.data >= corte && l.data <= agora);
  const saldo = validos.reduce((s, l) => s + l.pontos, 0);
  // Quanto vence nos próximos 30 dias, para avisar o aluno.
  const em30 = corte + 30 * DIA_MS;
  const vencendo = validos.filter((l) => +l.data < em30).reduce((s, l) => s + l.pontos, 0);
  return { saldo, vencendo };
}

/** Maior desconto (em %) que um saldo paga. */
export const pctDoSaldo = (saldo: number) => Math.min(TETO_PCT, Math.floor(saldo / PONTOS_POR_PCT));

export type SaldoPontos = {
  saldo: number;
  /** Desconto máximo disponível agora, em %. */
  pctDisponivel: number;
  /** Pontos que vencem nos próximos 30 dias. */
  vencendo: number;
};

/**
 * Saldo de pontos do aluno para desconto.
 * `ignorarMatricula`: no checkout, a cobrança pendente do mesmo curso vai ser
 * substituída pela nova, então os pontos que ela segurava voltam a valer.
 */
export async function saldoDePontos(userId: string, opts: { ignorarMatricula?: string } = {}): Promise<SaldoPontos> {
  const agora = new Date();
  const [ganhos, pagamentos] = await Promise.all([
    eventosDePontos([userId]),
    prisma.payment.findMany({
      where: {
        enrollment: { userId },
        pontosUsados: { gt: 0 },
        OR: [
          { status: "PAID" },
          { status: "PENDING", createdAt: { gte: new Date(+agora - RESERVA_PENDENTE_DIAS * DIA_MS) } },
        ],
        ...(opts.ignorarMatricula ? { NOT: { enrollmentId: opts.ignorarMatricula, status: "PENDING" } } : {}),
      },
      select: { pontosUsados: true, createdAt: true },
    }),
  ]);
  const { saldo, vencendo } = calcularSaldo(
    ganhos,
    pagamentos.map((p) => ({ data: p.createdAt, pontos: p.pontosUsados ?? 0 })),
    agora,
  );
  return { saldo, pctDisponivel: pctDoSaldo(saldo), vencendo };
}
