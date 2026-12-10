import { prisma } from "@/lib/prisma";
import { eventosDePontos } from "@/lib/pontos";

/**
 * Ranking semanal por turma, aprovado pela Dra. Vera em 10/12/2026.
 *
 * - Só pontos de estudo da semana (aulas, provas, flashcards com limite
 *   diário, certificados). Nota de prova nunca aparece.
 * - A semana começa na segunda-feira, 0h de Brasília, e o placar zera.
 * - Só entra quem ativou, e aparece pelo apelido que escolheu.
 * - Mostra o top 10; quem participa vê também a própria posição.
 */

export const TOP = 10;

/** Segunda-feira 0h (Brasília) da semana de `agora`, e a segunda seguinte. */
export function semanaAtual(agora = new Date()) {
  // Brasília é UTC−3 o ano todo desde 2019 (sem horário de verão).
  const br = new Date(+agora - 3 * 60 * 60 * 1000);
  const diaSemana = (br.getUTCDay() + 6) % 7; // 0 = segunda
  const inicio = new Date(Date.UTC(br.getUTCFullYear(), br.getUTCMonth(), br.getUTCDate() - diaSemana, 3));
  const fim = new Date(+inicio + 7 * 24 * 60 * 60 * 1000);
  return { inicio, fim };
}

export type LinhaRanking = { posicao: number; apelido: string; pontos: number; souEu: boolean };

export type RankingTurma = {
  courseId: string;
  curso: string;
  participantes: number;
  top: LinhaRanking[];
  /** Linha do próprio aluno quando ele participa e ficou fora do top. */
  eu: LinhaRanking | null;
};

/** Ranking da semana em cada curso em que o aluno está matriculado. */
export async function rankingsDoAluno(userId: string, agora = new Date()): Promise<RankingTurma[]> {
  const { inicio } = semanaAtual(agora);
  const matriculas = await prisma.enrollment.findMany({
    where: { userId, status: { in: ["ACTIVE", "COMPLETED"] } },
    select: { course: { select: { id: true, title: true } } },
    orderBy: { enrolledAt: "desc" },
  });
  if (matriculas.length === 0) return [];

  const cursos = matriculas.map((m) => m.course);
  const colegas = await prisma.enrollment.findMany({
    where: {
      courseId: { in: cursos.map((c) => c.id) },
      status: { in: ["ACTIVE", "COMPLETED"] },
      user: { rankingAtivo: true },
    },
    select: { courseId: true, user: { select: { id: true, rankingApelido: true } } },
  });

  const ids = [...new Set(colegas.map((c) => c.user.id))];
  const eventos = await eventosDePontos(ids, inicio);
  const pontosPorAluno = new Map<string, number>();
  for (const e of eventos) if (e.data <= agora) pontosPorAluno.set(e.userId, (pontosPorAluno.get(e.userId) ?? 0) + e.pontos);

  return cursos.map((curso) => {
    const linhas = colegas
      .filter((c) => c.courseId === curso.id)
      .map((c) => ({
        userId: c.user.id,
        apelido: c.user.rankingApelido?.trim() || "Aluno",
        pontos: pontosPorAluno.get(c.user.id) ?? 0,
      }))
      .filter((l) => l.pontos > 0 || l.userId === userId)
      .sort((a, b) => b.pontos - a.pontos || a.apelido.localeCompare(b.apelido));

    // Empate divide a mesma posição (1, 2, 2, 4…).
    const ranqueadas: (LinhaRanking & { userId: string })[] = [];
    linhas.forEach((l, i) => {
      const posicao = i > 0 && linhas[i - 1].pontos === l.pontos ? ranqueadas[i - 1].posicao : i + 1;
      ranqueadas.push({ userId: l.userId, posicao, apelido: l.apelido, pontos: l.pontos, souEu: l.userId === userId });
    });

    const semId = (l: LinhaRanking & { userId: string }): LinhaRanking => ({ posicao: l.posicao, apelido: l.apelido, pontos: l.pontos, souEu: l.souEu });
    const top = ranqueadas.slice(0, TOP);
    const minha = ranqueadas.find((l) => l.souEu);
    return {
      courseId: curso.id,
      curso: curso.title,
      participantes: ranqueadas.length,
      top: top.map(semId),
      eu: minha && !top.includes(minha) ? semId(minha) : null,
    };
  });
}

/** Apelido aceito: 2 a 20 letras, números, espaço, ponto ou hífen. */
export function validarApelido(bruto: unknown): string | null {
  if (typeof bruto !== "string") return null;
  const a = bruto.trim().replace(/\s+/g, " ");
  return /^[\p{L}\p{N} .\-]{2,20}$/u.test(a) ? a : null;
}
