import { prisma } from "@/lib/prisma";

/**
 * Gamificação calculada, não acumulada.
 *
 * Nada aqui é gravado: pontos, ofensiva e medalhas são derivados do histórico
 * que a plataforma já registra (aulas concluídas, provas feitas, sessões de
 * flashcards, certificados). A consequência prática é que as regras abaixo
 * podem mudar a qualquer momento sem corromper saldo de ninguém, não existe
 * risco de contar duas vezes, e quem já estudou entra com o que merece.
 *
 * A única coisa gravada é quais medalhas o aluno já abriu (MedalhaResgatada),
 * para destacar as novas. Isso não dá nem tira ponto nenhum.
 */

// ── Regras de pontuação ──────────────────────────────────────────────────────
export const XP = {
  lesson: 10,          // por aula concluída
  flashcardSession: 5, // por sessão de flashcards finalizada
  flashcardCard: 1,    // por card revisado
  quizPassed: 100,     // por prova aprovada
  firstTryBonus: 50,   // aprovado já na primeira tentativa
  perfectBonus: 50,    // prova sem nenhum erro
  certificate: 200,    // por certificado emitido
  // Treino: só a PRIMEIRA vez que o aluno acerta cada questão pontua. Sem isso,
  // bastaria repetir o mesmo treino para acumular pontos sem aprender nada.
  practiceQuestion: 2,
} as const;

const TZ = "America/Sao_Paulo";

/** Data no formato AAAA-MM-DD no fuso de Brasília (não em UTC). */
function diaBR(date: Date): string {
  // en-CA formata como AAAA-MM-DD
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(date);
}

/** Soma dias a uma data no formato AAAA-MM-DD. */
function somaDias(dia: string, delta: number): string {
  const [a, m, d] = dia.split("-").map(Number);
  const dt = new Date(Date.UTC(a, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + delta);
  return dt.toISOString().slice(0, 10);
}

/** Um dia da faixa semanal (os 7 círculos): `dia` em AAAA-MM-DD, fuso de Brasília. */
export type DiaSemana = { dia: string; ativo: boolean; hoje: boolean };

export type Streak = {
  atual: number;
  recorde: number;
  diasAtivos: number;
  ultimoDia: string | null;
  /** Últimos 7 dias, do mais antigo a hoje. */
  semana: DiaSemana[];
};

/** Os últimos 7 dias terminando hoje, marcando os que tiveram estudo. */
function montarSemana(dias: Set<string>, hojeBR: string): DiaSemana[] {
  return Array.from({ length: 7 }, (_, i) => {
    const dia = somaDias(hojeBR, i - 6);
    return { dia, ativo: dias.has(dia), hoje: i === 6 };
  });
}

/**
 * Ofensiva a partir dos dias em que houve qualquer atividade.
 *
 * A sequência continua viva se o último dia ativo é hoje ou ontem — quem
 * estudou ontem à noite e ainda não abriu a plataforma hoje não perde a
 * sequência no meio do dia.
 */
export function calcularOfensiva(datas: Date[], hoje = new Date()): Streak {
  const hojeBR = diaBR(hoje);
  if (datas.length === 0)
    return { atual: 0, recorde: 0, diasAtivos: 0, ultimoDia: null, semana: montarSemana(new Set(), hojeBR) };

  const dias = [...new Set(datas.map(diaBR))].sort();
  const ontemBR = somaDias(hojeBR, -1);
  const ultimo = dias[dias.length - 1];

  // Recorde: maior sequência de dias consecutivos em todo o histórico
  let recorde = 1;
  let corrente = 1;
  for (let i = 1; i < dias.length; i++) {
    if (dias[i] === somaDias(dias[i - 1], 1)) {
      corrente++;
      recorde = Math.max(recorde, corrente);
    } else {
      corrente = 1;
    }
  }

  // Atual: só conta se o último dia ativo for hoje ou ontem
  let atual = 0;
  if (ultimo === hojeBR || ultimo === ontemBR) {
    atual = 1;
    for (let i = dias.length - 1; i > 0; i--) {
      if (dias[i - 1] === somaDias(dias[i], -1)) atual++;
      else break;
    }
  }

  return {
    atual,
    recorde,
    diasAtivos: dias.length,
    ultimoDia: ultimo,
    semana: montarSemana(new Set(dias), hojeBR),
  };
}

// ── Níveis ───────────────────────────────────────────────────────────────────
// Pontos mínimos de cada nível. Calibrado em 10/12/2026 com a atividade real:
// metade dos alunos tinha até ~150 pontos e o mais ativo ~1.500, então os
// primeiros níveis chegam rápido e os últimos ficam como meta de longo prazo.
// Os nomes ficam nas traduções (novaArea.componentes.progresso.niveis).
export const NIVEIS = [0, 100, 300, 700, 1500, 3000] as const;

export type Nivel = {
  /** 1 a NIVEIS.length */
  numero: number;
  minimo: number;
  /** Pontos que abrem o próximo nível; null no último. */
  proximo: number | null;
  /** 0–100, quanto já andou dentro do nível atual. */
  pct: number;
};

export function calcularNivel(xp: number): Nivel {
  let i = 0;
  while (i + 1 < NIVEIS.length && xp >= NIVEIS[i + 1]) i++;
  const minimo = NIVEIS[i];
  const proximo = i + 1 < NIVEIS.length ? NIVEIS[i + 1] : null;
  const pct = proximo === null ? 100 : Math.round(((xp - minimo) / (proximo - minimo)) * 100);
  return { numero: i + 1, minimo, proximo, pct };
}

// ── Medalhas em degraus ─────────────────────────────────────────────────────
// Cada família de medalha tem metas crescentes (o "10 dias" com barrinha do
// Google). Também calibradas em 10/12/2026: a maior sequência registrada era
// de 7 dias e o aluno com mais aulas tinha 66. Medalha de degrau único é a
// que se ganha de uma vez (aprovado de primeira, prova sem erro).
export const MEDALHAS = {
  ofensiva: [3, 7, 15, 30],        // melhor sequência de dias seguidos
  assiduidade: [5, 15, 30, 60],    // total de dias com estudo (sem exigir dias seguidos)
  aulas: [10, 25, 50, 100],        // aulas concluídas
  provas: [1, 4, 8, 16],           // provas de módulo aprovadas
  flashcards: [25, 100, 250, 500], // cards revisados
  certificados: [1, 3, 5],         // certificados emitidos
  "de-primeira": [1],              // aprovado na primeira tentativa
  "sem-erro": [1],                 // prova inteira sem erro
} as const satisfies Record<string, readonly number[]>;

export type MedalhaId = keyof typeof MEDALHAS;

export type Medalha = {
  id: MedalhaId;
  degraus: readonly number[];
  /** Quanto o aluno já tem na métrica da medalha. */
  valor: number;
  /** Degraus alcançados (0 = ainda bloqueada). */
  nivel: number;
  /** Próxima meta, ou null se já completou todos os degraus. */
  proximaMeta: number | null;
  conquistada: boolean;
  /** Degraus alcançados que o aluno ainda não abriu — destacados como novidade. */
  aResgatar: number[];
};

/** Chave gravada em MedalhaResgatada: "<família>:<degrau>". */
export const chaveMedalha = (id: string, degrau: number) => `${id}:${degrau}`;

export function montarMedalha(id: MedalhaId, valor: number, resgatadas: Set<string>): Medalha {
  const degraus = MEDALHAS[id];
  const nivel = degraus.filter((meta) => valor >= meta).length;
  const aResgatar: number[] = [];
  for (let d = 1; d <= nivel; d++) if (!resgatadas.has(chaveMedalha(id, d))) aResgatar.push(d);
  return {
    id,
    degraus,
    valor,
    nivel,
    proximaMeta: nivel < degraus.length ? degraus[nivel] : null,
    conquistada: nivel > 0,
    aResgatar,
  };
}

/** Todas as chaves que o aluno tem direito de resgatar hoje. */
export function chavesConquistadas(medalhas: Medalha[]): string[] {
  return medalhas.flatMap((m) => Array.from({ length: m.nivel }, (_, i) => chaveMedalha(m.id, i + 1)));
}

/** `chave` identifica a linha para a tradução (novaArea.componentes.progresso.itens). */
export type PontosDetalhe = { chave: string; rotulo: string; quantidade: number; pontos: number };

export type EstatisticasAluno = {
  xp: number;
  detalhe: PontosDetalhe[];
  ofensiva: Streak;
  medalhas: Medalha[];
  nivel: Nivel;
  /** Degraus de medalha conquistados e ainda não abertos. */
  totalAResgatar: number;
  aulasConcluidas: number;
  provasAprovadas: number;
};

/** Estatísticas do aluno, calculadas do histórico. */
export async function calcularEstatisticas(userId: string): Promise<EstatisticasAluno> {
  const [progressos, sessoes, tentativas, certificados, treinosCertos, treinosTodos, resgates] = await Promise.all([
    prisma.progress.findMany({
      where: { completed: true, enrollment: { userId } },
      select: { completedAt: true, updatedAt: true },
    }),
    prisma.flashcardStudySession.findMany({
      where: { userId, finishedAt: { not: null } },
      select: { finishedAt: true, cardsReviewed: true },
    }),
    prisma.moduleQuizAttempt.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
      select: { quizId: true, score: true, total: true, passed: true, createdAt: true },
    }),
    prisma.certificate.findMany({ where: { userId }, select: { issueDate: true } }),
    // Questões distintas já acertadas no treino — cada uma pontua uma só vez
    prisma.moduleQuizPractice.findMany({
      where: { userId, correct: true },
      select: { questionId: true },
      distinct: ["questionId"],
    }),
    // Todas as respostas de treino, só pelas datas (para a ofensiva)
    prisma.moduleQuizPractice.findMany({ where: { userId }, select: { createdAt: true } }),
    prisma.medalhaResgatada.findMany({ where: { userId }, select: { chave: true } }),
  ]);

  // ── Provas: aprovação conta uma vez por prova ──────────────────────────────
  const porProva = new Map<string, typeof tentativas>();
  for (const t of tentativas) {
    const lista = porProva.get(t.quizId) ?? [];
    lista.push(t);
    porProva.set(t.quizId, lista);
  }

  let aprovadas = 0;
  let dePrimeira = 0;
  let semErro = 0;
  for (const lista of porProva.values()) {
    const idxAprovacao = lista.findIndex((t) => t.passed);
    if (idxAprovacao === -1) continue;
    aprovadas++;
    if (idxAprovacao === 0) dePrimeira++;
    if (lista.some((t) => t.passed && t.total > 0 && t.score === t.total)) semErro++;
  }

  const cardsRevisados = sessoes.reduce((s, x) => s + x.cardsReviewed, 0);

  const detalhe: PontosDetalhe[] = [
    { chave: "aulas", rotulo: "Aulas concluídas", quantidade: progressos.length, pontos: progressos.length * XP.lesson },
    { chave: "sessoesFlashcards", rotulo: "Sessões de flashcards", quantidade: sessoes.length, pontos: sessoes.length * XP.flashcardSession },
    { chave: "cardsRevisados", rotulo: "Cards revisados", quantidade: cardsRevisados, pontos: cardsRevisados * XP.flashcardCard },
    { chave: "provasAprovadas", rotulo: "Provas aprovadas", quantidade: aprovadas, pontos: aprovadas * XP.quizPassed },
    { chave: "dePrimeira", rotulo: "Aprovado de primeira", quantidade: dePrimeira, pontos: dePrimeira * XP.firstTryBonus },
    { chave: "semErro", rotulo: "Prova sem erro", quantidade: semErro, pontos: semErro * XP.perfectBonus },
    { chave: "certificados", rotulo: "Certificados", quantidade: certificados.length, pontos: certificados.length * XP.certificate },
    { chave: "treino", rotulo: "Questões dominadas no treino", quantidade: treinosCertos.length, pontos: treinosCertos.length * XP.practiceQuestion },
  ].filter((d) => d.quantidade > 0);

  const xp = detalhe.reduce((s, d) => s + d.pontos, 0);

  // ── Ofensiva: qualquer atividade conta ────────────────────────────────────
  const datas: Date[] = [
    ...progressos.map((p) => p.completedAt ?? p.updatedAt),
    ...sessoes.map((s) => s.finishedAt!),
    ...tentativas.map((t) => t.createdAt),
    ...treinosTodos.map((t) => t.createdAt),
  ].filter(Boolean);
  const ofensiva = calcularOfensiva(datas);

  const resgatadas = new Set(resgates.map((r) => r.chave));
  const valores: Record<MedalhaId, number> = {
    ofensiva: ofensiva.recorde,
    assiduidade: ofensiva.diasAtivos,
    aulas: progressos.length,
    provas: aprovadas,
    flashcards: cardsRevisados,
    certificados: certificados.length,
    "de-primeira": dePrimeira,
    "sem-erro": semErro,
  };
  const medalhas = (Object.keys(MEDALHAS) as MedalhaId[]).map((id) => montarMedalha(id, valores[id], resgatadas));

  return {
    xp,
    detalhe,
    ofensiva,
    medalhas,
    nivel: calcularNivel(xp),
    totalAResgatar: medalhas.reduce((n, m) => n + m.aResgatar.length, 0),
    aulasConcluidas: progressos.length,
    provasAprovadas: aprovadas,
  };
}

export type DominioTema = { tema: string; acertos: number; total: number; pct: number };

/**
 * Desempenho por tema, reconstruído das respostas das provas.
 *
 * Cada tentativa guarda as questões que foram sorteadas e a alternativa que o
 * aluno marcou; cruzando com o tema e o gabarito de cada questão, sabemos em
 * que assunto ele acerta e em qual erra. Passando `userId`, é o desempenho do
 * aluno; sem ele, é o da turma inteira.
 */
export async function calcularDominioPorTema(
  courseId: string,
  userId?: string,
): Promise<DominioTema[]> {
  const tentativas = await prisma.moduleQuizAttempt.findMany({
    where: {
      ...(userId ? { userId } : {}),
      quiz: { module: { courseId } },
    },
    select: { answers: true, servedQuestionIds: true },
  });
  if (tentativas.length === 0) return [];

  const questoes = await prisma.moduleQuizQuestion.findMany({
    where: { quiz: { module: { courseId } } },
    select: { id: true, topic: true, options: { select: { id: true, isCorrect: true } } },
  });

  const mapa = new Map(
    questoes.map((q) => [
      q.id,
      { tema: q.topic ?? "Sem tema", correta: q.options.find((o) => o.isCorrect)?.id ?? null },
    ]),
  );

  const acc = new Map<string, { acertos: number; total: number }>();

  for (const t of tentativas) {
    const respostas = (t.answers ?? {}) as Record<string, string>;
    for (const qid of t.servedQuestionIds) {
      const q = mapa.get(qid);
      if (!q || !q.correta) continue;
      const atual = acc.get(q.tema) ?? { acertos: 0, total: 0 };
      atual.total++;
      if (respostas[qid] === q.correta) atual.acertos++;
      acc.set(q.tema, atual);
    }
  }

  return [...acc.entries()]
    .map(([tema, v]) => ({
      tema,
      acertos: v.acertos,
      total: v.total,
      pct: v.total > 0 ? Math.round((v.acertos / v.total) * 100) : 0,
    }))
    .sort((a, b) => a.pct - b.pct); // mais fraco primeiro — é o que interessa ver
}
