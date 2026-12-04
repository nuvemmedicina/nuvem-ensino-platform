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
    titulo: "Curso de Doença Celíaca na Gastroenterologia Pediátrica",
    marca: "NU.V.E.M Ensino · planejamento de curso",
    intro:
      'Dra. Vera, estas são as informações de que preciso para montar o curso e passar o orçamento. Pode responder aos poucos: o que ainda não estiver definido, marque "ainda não sei" ou deixe em branco.',
    jaDefinido: [
      "Plataforma: Google Meet, tanto para gravar as aulas quanto para as aulas ao vivo, se houver.",
      "Acesso do aluno por 1 ano.",
    ],
    secoes: [
      {
        titulo: "Aulas ao vivo",
        perguntas: [
          { id: "aoVivo", label: "Teremos aulas ao vivo?", dica: "Além das aulas gravadas.", tipo: "r", opcoes: ["Sim", "Não", "Ainda não sei"] },
          {
            id: "aoVivoQtd",
            label: "Quantas e com que frequência?",
            dica: "Por exemplo: uma por módulo, uma por mês.",
            tipo: "t",
            se: { id: "aoVivo", valores: ["Sim", "Ainda não sei"] },
          },
        ],
      },
      {
        titulo: "Professores",
        perguntas: [
          { id: "professora", label: "Nome completo da professora de Curitiba, com CRM e RQE", tipo: "t" },
          { id: "outrosProf", label: "Haverá outros professores? Quem são?", dica: "Nome e especialidade de cada um.", tipo: "a" },
          {
            id: "fotos",
            label: "Foto e minicurrículo de cada professor",
            tipo: "r",
            opcoes: ["Eu envio para a Ana", "A Ana pode pedir direto a cada professor"],
          },
        ],
      },
      {
        titulo: "Conteúdo",
        perguntas: [
          {
            id: "ementa",
            label: "Já existe uma ementa ou lista de temas?",
            tipo: "r",
            opcoes: ["Sim, envio para a Ana", "Sim, escrevo abaixo", "Ainda não"],
          },
          { id: "ementaTexto", label: "Ementa ou lista de temas", tipo: "a", se: { id: "ementa", valores: ["Sim, escrevo abaixo"] } },
          { id: "modulos", label: "Quantos módulos, mais ou menos?", tipo: "n" },
          { id: "aulas", label: "Quantas aulas gravadas, mais ou menos?", tipo: "n" },
          {
            id: "duracao",
            label: "Duração média de cada aula",
            tipo: "r",
            opcoes: ["Até 20 min", "De 20 a 40 min", "De 40 a 60 min", "Mais de 60 min", "Ainda não sei"],
          },
          {
            id: "publico",
            label: "Para quem é o curso?",
            dica: "Pode marcar mais de um.",
            tipo: "c",
            opcoes: ["Pediatras", "Gastropediatras", "Gastroenterologistas", "Nutricionistas", "Residentes", "Outros"],
          },
          { id: "publicoOutros", label: "Quais outros?", tipo: "t", se: { id: "publico", valores: ["Outros"] } },
          { id: "cargaHoraria", label: "Carga horária do certificado", dica: "Em horas.", tipo: "t" },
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
            label: "Teremos provas, como no DICI?",
            tipo: "r",
            opcoes: ["Sim, as questões vêm prontas", "Sim, a Ana elabora com os professores", "Sem provas", "Ainda não sei"],
          },
          {
            id: "apostilas",
            label: "Teremos apostila e flashcards por tema, como no DICI?",
            tipo: "r",
            opcoes: ["Sim", "Não", "Ainda não sei"],
          },
        ],
      },
      {
        titulo: "Lançamento e venda",
        perguntas: [
          { id: "lancamento", label: "Quando as vendas começam?", dica: "Data ou mês aproximado.", tipo: "t" },
          { id: "inicio", label: "Quando o curso começa?", tipo: "t" },
          { id: "gravacoes", label: "Há datas previstas para as gravações?", tipo: "t" },
          { id: "preco", label: "Preço, parcelamento e número de vagas", dica: "Se já tiver uma ideia.", tipo: "a" },
          {
            id: "idiomas",
            label: "Idiomas do curso",
            tipo: "r",
            opcoes: ["Só português", "Português, espanhol e inglês, como o DICI", "Ainda não sei"],
          },
          { id: "divulgacao", label: "Quem cuida da divulgação?", tipo: "r", opcoes: ["A Ana", "Outra pessoa", "Ainda não sei"] },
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
