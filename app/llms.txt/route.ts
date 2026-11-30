import { prisma } from "@/lib/prisma";
import { APP_URL } from "@/lib/appUrl";
import { CONTATO_ENSINO } from "@/lib/seo";

export const revalidate = 3600;

/**
 * /llms.txt: resumo factual da NU.V.E.M Ensino para buscadores e assistentes
 * de IA. Cursos e instrutores saem do banco, a mesma fonte das páginas, para
 * não ficarem desatualizados. Sem preços (mudam com as campanhas), sem
 * avaliações e sem adjetivos promocionais; "especialista" só aparece se estiver
 * no cadastro do instrutor.
 */
const URL = (path: string) => `${APP_URL}${path}`;

const MODALIDADE: Record<string, string> = {
  ONLINE: "Online",
  HANDS_ON: "Presencial (hands-on)",
  HYBRID: "Híbrido (online e presencial)",
};

const CABECALHO = `# NU.V.E.M Ensino

> Plataforma de cursos para profissionais de saúde em gastroenterologia, motilidade digestiva, distúrbios da interação cérebro-intestino (DICI), testes respiratórios (H₂, CH₄ e H₂S), manometria, pHmetria e fisioterapia pélvica. Cursos online, ao vivo e presenciais, com sede em Belo Horizonte (MG), Brasil. Gestão certificada pela norma ISO 9001.

## Dados

- Nome: NU.V.E.M Ensino
- Site: ${APP_URL}
- Cidade: Belo Horizonte – MG, Brasil
- E-mail: ${CONTATO_ENSINO.email}
- WhatsApp: (31) 97229-1029 (${CONTATO_ENSINO.whatsappUrl})
- Instagram: ${CONTATO_ENSINO.instagram}
- YouTube: ${CONTATO_ENSINO.youtube}
- Fundadoras: Dra. Vera Ângelo e Dra. Eliane Basques, que também fundaram a clínica NU.V.E.M Medicina (${CONTATO_ENSINO.clinica})
- Público: médicos, fisioterapeutas e outros profissionais de saúde
- Idiomas do site: português, inglês e espanhol`;

const PAGINAS = `## Páginas principais

- [Início](${APP_URL})
- [Cursos](${URL("/cursos")})
- [Instrutores](${URL("/instrutores")})
- [Sobre](${URL("/sobre")})
- [Perguntas frequentes](${URL("/faq")})
- [Livros da Dra. Vera Ângelo](${URL("/livros")})
- [Contato](${URL("/contato")})
- [Verificar certificado](${URL("/verificar")})`;

const RODAPE = `## Aviso

Os cursos têm caráter educacional e são destinados a profissionais de saúde. Valores, datas e vagas mudam com cada turma: consulte a página de cada curso. Para atendimento clínico (consultas e exames), o site é ${CONTATO_ENSINO.clinica}.`;

const limpa = (t: string | null | undefined) => (t ?? "").replace(/\s+/g, " ").trim();

async function secaoCursos() {
  const cursos = await prisma.course.findMany({
    where: { status: "PUBLISHED" },
    select: {
      slug: true, title: true, shortDesc: true, category: true, hours: true,
      startDateLabel: true, location: true,
      instructor: { select: { user: { select: { name: true } } } },
    },
    orderBy: { createdAt: "desc" },
  });
  if (cursos.length === 0) return "";
  const linhas = cursos.map((c) => {
    const partes = [
      MODALIDADE[c.category] ?? c.category,
      c.hours ? `${c.hours}h` : null,
      limpa(c.startDateLabel) || null,
      c.category !== "ONLINE" ? limpa(c.location) || null : null,
      c.instructor?.user?.name ? `com ${c.instructor.user.name}` : null,
    ].filter(Boolean);
    const desc = limpa(c.shortDesc);
    return `- [${limpa(c.title)}](${URL(`/cursos/${c.slug}`)}): ${partes.join(" · ")}${desc ? `. ${desc}` : ""}`;
  });
  return `## Cursos publicados\n\n${linhas.join("\n")}`;
}

async function secaoInstrutores() {
  const instrutores = await prisma.instructor.findMany({
    select: { title: true, crm: true, rqe: true, user: { select: { name: true } } },
    orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
  });
  if (instrutores.length === 0) return "";
  const linhas = instrutores.map((i) => {
    const partes = [limpa(i.user?.name), limpa(i.title), [limpa(i.crm), limpa(i.rqe)].filter(Boolean).join(" · ")].filter(Boolean);
    return `- ${partes.join(" · ")}`;
  });
  return `## Instrutores\n\nDetalhes em ${URL("/instrutores")}.\n\n${linhas.join("\n")}`;
}

export async function GET() {
  let cursos = "";
  let instrutores = "";
  try {
    [cursos, instrutores] = await Promise.all([secaoCursos(), secaoInstrutores()]);
  } catch {
    // Banco indisponível: serve o restante em vez de derrubar a rota.
  }
  const corpo = [CABECALHO, cursos, instrutores, PAGINAS, RODAPE].filter(Boolean).join("\n\n") + "\n";
  return new Response(corpo, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
