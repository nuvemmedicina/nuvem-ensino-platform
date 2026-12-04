/**
 * Questionários respondidos por link secreto, sem login
 * (/questionario/<slug>?k=<token>).
 *
 * As perguntas ficam aqui; o link e as respostas, na tabela
 * QuestionarioResposta. Para abrir um questionário novo: acrescente a
 * definição abaixo e rode `npx tsx prisma/criar-questionario.ts <slug>`,
 * que cria o registro e mostra o link. Para ler as respostas:
 * `npx tsx prisma/ler-questionario.ts <slug>`.
 */
import { timingSafeEqual } from "node:crypto";

export type Pergunta = {
  id: string;
  label: string;
  dica?: string;
  /** r = escolha única, c = várias escolhas, t = texto curto, a = texto longo, n = número */
  tipo: "r" | "c" | "t" | "a" | "n";
  opcoes?: string[];
  /** Só aparece quando a pergunta `id` tem uma destas respostas. */
  se?: { id: string; valores: string[] };
};

export type Questionario = {
  titulo: string;
  marca: string;
  intro: string;
  jaDefinido?: string[];
  secoes: { titulo: string; perguntas: Pergunta[] }[];
};

export type Respostas = Record<string, string | string[]>;

export const QUESTIONARIOS: Record<string, Questionario> = {
  "curso-celiaca": {
    titulo: "Intestino em Foco",
    marca: "NU.V.E.M Ensino · planejamento de curso",
    intro:
      'Dra. Vera, obrigada pelas primeiras respostas! Atualizei o questionário com o programa do curso: o que já está definido aparece abaixo, e ficaram só as perguntas em aberto. O que ainda não souber, marque "ainda não sei" ou deixe em branco.',
    jaDefinido: [
      "Programa proposto: 8 módulos e 60 h (40 h de aulas gravadas, 12 h de atividades orientadas e 8 h de avaliações).",
      "Público: gastropediatras e alergologistas.",
      "Só aulas gravadas, sem aulas ao vivo.",
      "Liberação de março a junho de 2027, dois módulos por mês.",
      "Uma avaliação on-line ao fim de cada módulo.",
      "Gravação pelo Google Meet.",
      "Apostila e flashcards por módulo, como no DICI.",
      "Acesso do aluno por 1 ano.",
      "Divulgação feita pela Ana.",
    ],
    secoes: [
      {
        titulo: "Professores",
        perguntas: [
          { id: "professora", label: "Nome completo da professora de Curitiba, com CRM e RQE", tipo: "t" },
          { id: "outrosProf", label: "Haverá outros professores? Quem são?", dica: "Nome e especialidade de cada um.", tipo: "a" },
          {
            id: "contatos",
            label: "WhatsApp ou e-mail de cada professor",
            dica: "Para a Ana agendar as gravações direto com eles.",
            tipo: "a",
          },
          {
            id: "fotos",
            label: "Foto e minicurrículo de cada professor",
            tipo: "r",
            opcoes: ["Eu envio para a Ana", "A Ana pode pedir direto a cada professor"],
          },
        ],
      },
      {
        titulo: "Aulas e atividades",
        perguntas: [
          {
            id: "aulas",
            label: "Em quantos vídeos se dividem as 40 h de aulas, mais ou menos?",
            dica: "A gravação e a edição são orçadas por vídeo.",
            tipo: "n",
          },
          {
            id: "duracao",
            label: "Duração média de cada aula",
            tipo: "r",
            opcoes: ["Até 20 min", "De 20 a 40 min", "De 40 a 60 min", "Mais de 60 min", "Ainda não sei"],
          },
          {
            id: "atividades",
            label: "Como devem funcionar as atividades orientadas (12 h no programa)?",
            dica: "Análise de casos e interpretação de exames.",
            tipo: "r",
            opcoes: [
              "Caso clínico com perguntas de múltipla escolha e resposta comentada, corrigido pela plataforma",
              "Caso clínico com resposta escrita, que o professor lê e comenta",
              "Ainda não sei",
            ],
          },
          {
            id: "atividadesQuem",
            label: "Quem prepara os casos das atividades?",
            tipo: "r",
            opcoes: ["Os professores mandam prontos", "A Ana monta com os professores", "Ainda não sei"],
          },
          {
            id: "slides",
            label: "Slides das aulas",
            tipo: "r",
            opcoes: [
              "Os professores mandam prontos no padrão NU.V.E.M",
              "Os professores mandam e a Ana coloca no padrão",
              "Ainda não sei",
            ],
          },
          {
            id: "provas",
            label: "Questões das 8 avaliações (uma por módulo)",
            tipo: "r",
            opcoes: ["Sim, as questões vêm prontas", "Sim, a Ana elabora com os professores", "Sem provas", "Ainda não sei"],
          },
        ],
      },
      {
        titulo: "Venda",
        perguntas: [
          { id: "preco", label: "Preço, parcelamento e número de vagas", dica: "Se já tiver uma ideia.", tipo: "a" },
          {
            id: "idiomas",
            label: "Idiomas do curso",
            tipo: "r",
            opcoes: ["Só português", "Português, espanhol e inglês, como o DICI", "Ainda não sei"],
          },
        ],
      },
      {
        titulo: "Para terminar",
        perguntas: [{ id: "obs", label: "Algo mais que a Ana precise saber?", tipo: "a" }],
      },
    ],
  },
};

const LIMITE_TEXTO = { t: 500, n: 20, a: 5000 } as const;

/**
 * Guarda só o que o questionário pergunta: ids conhecidos, opções que
 * existem e textos com tamanho limitado. O resto é descartado.
 */
export function limparRespostas(q: Questionario, bruto: unknown): Respostas {
  const entrada = bruto && typeof bruto === "object" && !Array.isArray(bruto) ? (bruto as Record<string, unknown>) : {};
  const saida: Respostas = {};
  for (const p of q.secoes.flatMap((s) => s.perguntas)) {
    const v = entrada[p.id];
    if (p.tipo === "r") {
      if (typeof v === "string" && p.opcoes?.includes(v)) saida[p.id] = v;
    } else if (p.tipo === "c") {
      if (Array.isArray(v)) saida[p.id] = (p.opcoes ?? []).filter((o) => v.includes(o));
    } else if (typeof v === "string") {
      saida[p.id] = v.trim().slice(0, LIMITE_TEXTO[p.tipo]);
    }
  }
  return saida;
}

/** Compara o segredo do link sem vazar, pelo tempo de resposta, quantos caracteres batem. */
export function tokenConfere(esperado: string, recebido: unknown): boolean {
  if (typeof recebido !== "string" || !esperado) return false;
  const a = Buffer.from(esperado);
  const b = Buffer.from(recebido);
  return a.length === b.length && timingSafeEqual(a, b);
}
