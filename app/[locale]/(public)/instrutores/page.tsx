import { breadcrumbJsonLd, jsonLdGraph, personJsonLd } from "@/lib/seo";
import type { Metadata } from "next";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Check } from "lucide-react";
import { localizedCourse } from "@/lib/i18n-content";

// ── Fallback estático (usado enquanto os campos não forem preenchidos no admin) ─
const fallback: Record<string, {
  foto?: string;
  bio?: string;
  formacao?: string[];
  instagram?: string;
}> = {
  "dr-felipe-nelson": {
    foto: "/instructors/felipe-nelson.jpg",
    instagram: "https://www.instagram.com/felipenelson.gastro/",
    bio: "Gastroenterologista que atua em doenças motoras do esôfago, realizando manometria esofágica de alta resolução e pHmetria. Atua nas doenças relacionadas ao esôfago e estômago (refluxo gastroesofágico, gastrites, acalásia e espasmo esofagiano), além de ter experiência em Hepatologia e Doenças Inflamatórias Intestinais. Realiza consultas e exames na Clínica NU.V.E.M Medicina em Belo Horizonte.",
    formacao: [
      "Gastroenterologista pela Universidade de São Paulo (USP), Ribeirão Preto",
      "Doutorado pela Universidade de São Paulo (USP)",
      "Sócio Titular da Federação Brasileira de Gastroenterologia (FBG)",
    ],
  },
  "dra-vera-angelo": {
    foto: "/instructors/dra-vera.jpg",
    instagram: "https://www.instagram.com/veraangelo/",
    bio: "Responsável Técnica da Clínica NU.V.E.M Medicina e Ensino. Professora Convidada da pós-graduação em DGBIs e Manometria pelo Hospital Israelita Albert Einstein. Tutora de treinamentos em DGBIs e testes respiratórios. Autora de publicações na área de gastroenterologia e motilidade digestiva.",
    formacao: [
      "Mestre e Doutora em Patologia pela UFMG",
      "Gastroenterologista com Título de Especialista pela FBG",
      "Residência em Gastroenterologia, Hospital Felício Rocho",
      "Sócia Titular da GEDIIB e da Sociedade Brasileira de Motilidade Digestiva",
      "Autora: Doenças Funcionais em Gastrenterologia 2025, Métodos Diagnósticos 2025, Testes Respiratórios em Gastrenterologia: Hidrogênio, Metano e Helicobacter Pylori (Editora Rubio)",
    ],
  },
  "dra-anna-karoline": {
    foto: "/instructors/anna-karoline.jpg",
    instagram: "https://www.instagram.com/karolrocha.fisio/",
    bio: "Fisioterapeuta pélvica, com atuação clínica em avaliação e reabilitação das disfunções do assoalho pélvico. Doutoranda pela UNICAMP, alia rigor científico e experiência clínica para oferecer formação de alto nível a profissionais de saúde.",
    formacao: [
      "Graduação em Fisioterapia pela PUC-MG",
      "Mestrado em Ciências da Reabilitação pela UNIFAL-MG",
      "Doutoranda pela UNICAMP",
    ],
  },
  "dra-eliane-basques": {
    foto: "/instructors/dra-eliane.jpg",
    instagram: "https://www.instagram.com/elianebasques/",
    bio: "Cirurgiã Pediatra da Fundação Hospitalar do Estado de Minas Gerais (FHEMIG) e sócia proprietária da Clínica NU.V.E.M Medicina em Belo Horizonte. Atua em manometria anorretal de alta resolução e distúrbios funcionais do assoalho pélvico.",
    formacao: [
      "Graduação em Medicina pela UFMG (1994)",
      "Residência em Cirurgia Geral e Pediátrica",
      "RQE 9324 (Cirurgia Pediátrica) · RQE 70957 (Cirurgia Geral)",
      "Mestre em Saúde da Criança e do Adolescente",
      "Pós-graduação em DGBIs, Instituto Israelita Albert Einstein",
    ],
  },
  "dr-wanderley-bertoni": {
    foto: "/instructors/wanderley-bertoni.jpg",
    bio: "Gastroenterologista formado pela UFRJ e professor do curso de Medicina da FAMINAS-Muriaé. Especialista em Endoscopia Digestiva, atua clinicamente no diagnóstico e tratamento de doenças da cavidade oral.",
    formacao: [
      "Graduação em Medicina pela UFRJ",
      "Especialista em Gastroenterologia",
      "Especialista em Endoscopia Digestiva, RQE 24610, RQE 38052",
      "Professor de Medicina, FAMINAS-Muriaé",
    ],
  },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "instructors.meta" });
  return {
    title: t("title"),
    description: t("description"),
    alternates: {
      canonical: locale === "en" ? "/en/instructors" : locale === "es" ? "/es/instructores" : "/instrutores",
      languages: {
        pt: "/instrutores",
        en: "/en/instructors",
        es: "/es/instructores",
        "x-default": "/instrutores",
      },
    },
    openGraph: {
      title: `${t("title")} | NU.V.E.M Ensino`,
      description: t("description"),
      url: locale === "en" ? "/en/instructors" : locale === "es" ? "/es/instructores" : "/instrutores",
      locale: locale === "en" ? "en_US" : locale === "es" ? "es_ES" : "pt_BR",
    },
  };
}

// Lê os professores do banco; a página é refeita no máximo uma vez por hora.
export const revalidate = 3600;

export default async function InstrutoresPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "instructors" });

  const instructors = await prisma.instructor.findMany({
    include: {
      user: { select: { name: true, image: true } },
      courses: {
        where: { status: "PUBLISHED" },
        select: {
          id: true, slug: true,
          title: true, shortDesc: true, description: true,
          titleEn: true, shortDescEn: true, descriptionEn: true,
          titleEs: true, shortDescEs: true, descriptionEs: true,
        },
      },
    },
    orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
  });

  const instrutoresLd = instructors.map((inst) => {
    const fb = fallback[inst.slug] ?? {};
    return personJsonLd({
      slug: inst.slug,
      name: inst.user.name,
      title: inst.title,
      crm: inst.crm,
      rqe: inst.rqe,
      bio: inst.bio ?? fb.bio ?? null,
      photo: inst.photoUrl ?? inst.user.image ?? fb.foto ?? null,
      instagram: inst.instagram ?? fb.instagram ?? null,
      linkedin: inst.linkedin ?? null,
    });
  });
  const caminho = breadcrumbJsonLd(locale, [
    { name: t("title"), path: locale === "en" ? "/en/instructors" : locale === "es" ? "/es/instructores" : "/instrutores" },
  ]);

  // Biografia e formação só existem em português no banco
  const soEmPortugues = locale === "pt" ? undefined : "pt-BR";

  return (
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdGraph(...instrutoresLd, caminho) }} />
      <section className="in-parte pg">
        <div className="in-caixa">
          <header className="pg-topo">
            <p className="in-selo">{t("badge")}</p>
            <h1>{t("title")}</h1>
          </header>

          <ul className="it-lista">
            {instructors.map((inst, i) => {
              const fb = fallback[inst.slug] ?? {};
              // O banco tem prioridade; o texto fixo é só segurança
              const foto = inst.photoUrl ?? inst.user.image ?? fb.foto ?? null;
              const bio = inst.bio ?? fb.bio ?? null;
              const instagram = inst.instagram ?? fb.instagram ?? null;
              const registro = [inst.crm, inst.rqe].flatMap((r) => r?.split(" · ") ?? []).map((r) => r.trim());
              const formacao = inst.formation ? [inst.formation, ...(fb.formacao ?? []).slice(1)] : (fb.formacao ?? []);

              return (
                <li key={inst.id} id={inst.slug} className={formacao.length < 2 && inst.courses.length === 0 ? "it-breve" : undefined}>
                  <div className="in-foto">
                    {foto && <Image src={foto} alt={inst.user.name ?? ""} fill preload={i === 0} sizes="(min-width: 640px) 220px, 118px" />}
                  </div>
                  <div className="it-quem">
                    <h2>{inst.user.name}</h2>
                    {inst.title && <p>{inst.title}</p>}
                    {registro.length > 0 && <p className="in-registro">{registro.map((r) => <span key={r}>{r}</span>)}</p>}
                    {inst.institution && <p className="in-registro">{inst.institution}</p>}
                  </div>
                  <div className="it-texto">
                    {bio && <p lang={soEmPortugues}>{bio}</p>}
                    {formacao.length > 0 && (
                      <ul className="cp-lista" lang={soEmPortugues}>
                        {formacao.map((item) => (
                          <li key={item}>
                            <Check aria-hidden="true" />
                            {item}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  {(inst.courses.length > 0 || instagram || inst.linkedin) && <div className="it-mais">
                    {inst.courses.length > 0 && (
                      <ul className="it-cursos">
                        {inst.courses.map((c) => (
                          <li key={c.id}>
                            <Link href={{ pathname: "/cursos/[slug]", params: { slug: c.slug } }} className="in-link">
                              {localizedCourse(c, locale).title}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                    {(instagram || inst.linkedin) && (
                      <p className="cp-redes">
                        {inst.linkedin && <a href={inst.linkedin} target="_blank" rel="noopener noreferrer" className="in-link">LinkedIn</a>}
                        {instagram && <a href={instagram} target="_blank" rel="noopener noreferrer" className="in-link">Instagram</a>}
                      </p>
                    )}
                  </div>}
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </div>
  );
}
