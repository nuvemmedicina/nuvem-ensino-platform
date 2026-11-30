import { breadcrumbJsonLd, jsonLdGraph, personJsonLd } from "@/lib/seo";
import type { Metadata } from "next";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ExternalLink } from "lucide-react";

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

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className={className}>
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.5" fill="currentColor" strokeWidth={0} />
    </svg>
  );
}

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
        select: { id: true, title: true, slug: true },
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

  return (
    <div className="min-h-screen">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdGraph(...instrutoresLd, caminho) }} />
      <section className="bg-canvas px-4 py-16">
        <div className="max-w-5xl mx-auto">
          <span className="font-sans text-xs font-semibold tracking-[0.25em] uppercase text-accent opacity-80 mb-4 block">
            {t("badge")}
          </span>
          <h1 className="font-serif text-4xl font-light text-white">{t("title")}</h1>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 py-12">
        <div className="flex flex-col gap-6">
          {instructors.map((inst) => {
            const fb = fallback[inst.slug] ?? {};

            // DB tem prioridade; fallback estático como segurança
            const photo       = inst.photoUrl ?? inst.user.image ?? fb.foto ?? null;
            const bio         = inst.bio ?? fb.bio ?? null;
            const instagram   = inst.instagram ?? fb.instagram ?? null;
            const formacaoFb  = fb.formacao ?? [];

            // formation do DB vira o primeiro item da lista (se preenchido)
            const formacaoItems: string[] = inst.formation
              ? [inst.formation, ...formacaoFb.slice(inst.formation ? 1 : 0)]
              : formacaoFb;

            return (
              <div key={inst.id} className="bg-surface border border-border rounded-2xl p-6 sm:p-8">
                <div className="flex flex-col sm:flex-row gap-6">
                  {/* Foto */}
                  <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-2xl overflow-hidden shrink-0 bg-primary/10">
                    {photo ? (
                      <Image
                        src={photo}
                        alt={inst.user.name ?? ""}
                        fill
                        className="object-cover object-top"
                        sizes="128px"
                        unoptimized
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="font-serif text-3xl font-light text-primary/40">
                          {(inst.user.name ?? "?")[0]}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-start justify-between gap-3 mb-1">
                      <div>
                        <h2 className="font-serif text-xl font-medium text-foreground">
                          {inst.user.name}
                        </h2>
                        {inst.title && (
                          <p className="font-sans text-xs text-primary font-semibold mt-0.5">
                            {inst.title}
                          </p>
                        )}
                        {/* CRM / RQE */}
                        {(inst.crm || inst.rqe) && (
                          <p className="font-sans text-[10px] text-muted mt-0.5">
                            {[inst.crm, inst.rqe].filter(Boolean).join(" · ")}
                          </p>
                        )}
                        {/* Instituição */}
                        {inst.institution && (
                          <p className="font-sans text-[10px] text-muted/70 mt-0.5">{inst.institution}</p>
                        )}
                      </div>

                      {/* Links sociais */}
                      <div className="flex items-center gap-2">
                        {instagram && (
                          <a href={instagram} target="_blank" rel="noopener noreferrer"
                            aria-label="Instagram"
                            className="flex items-center gap-1.5 font-sans text-xs text-muted hover:text-primary transition-colors">
                            <InstagramIcon className="w-4 h-4" />
                            <span className="hidden sm:inline">
                              @{instagram.split("instagram.com/")[1]?.replace("/", "")}
                            </span>
                          </a>
                        )}
                        {inst.linkedin && (
                          <a href={inst.linkedin} target="_blank" rel="noopener noreferrer"
                            aria-label="LinkedIn"
                            className="p-1.5 rounded-lg text-muted hover:text-primary hover:bg-primary/10 transition-colors"
                            title="LinkedIn">
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        )}
                      </div>
                    </div>

                    {/* Biografia */}
                    {bio && (
                      <p className="font-sans text-sm text-muted leading-relaxed mt-3">{bio}</p>
                    )}

                    {/* Formação */}
                    {formacaoItems.length > 0 && (
                      <ul className="mt-3 space-y-1">
                        {formacaoItems.map((item, i) => (
                          <li key={i} className="flex items-start gap-2 font-sans text-xs text-muted">
                            <span className="text-primary mt-0.5 shrink-0">✓</span>
                            {item}
                          </li>
                        ))}
                      </ul>
                    )}

                    {/* Cursos */}
                    {inst.courses.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {inst.courses.map((c) => (
                          <Link
                            key={c.id}
                            href={{ pathname: "/cursos/[slug]", params: { slug: c.slug } }}
                            className="font-sans text-[11px] font-semibold px-3 py-1 rounded-full border border-primary/30 text-primary hover:bg-primary hover:text-white transition-colors"
                          >
                            {c.title.length > 40 ? c.title.slice(0, 40) + "…" : c.title}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
