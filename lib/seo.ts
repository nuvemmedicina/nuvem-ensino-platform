import { APP_URL } from "@/lib/appUrl";

/**
 * Dados estruturados (schema.org / JSON-LD) da NU.V.E.M Ensino.
 *
 * Fonte única para a organização, o site, as pessoas e o caminho das páginas.
 * Regras: só dados que o site já publica; sem avaliações (aggregateRating,
 * review) e sem "especialista" fora do que o cadastro do instrutor traz.
 */

export const ORG_ID = `${APP_URL}/#organization`;
export const WEBSITE_ID = `${APP_URL}/#website`;

export type Locale = "pt" | "en" | "es";
export const asLocale = (l: string): Locale => (l === "en" || l === "es" ? l : "pt");

export const CONTATO_ENSINO = {
  email: "cursos@nuvemensino.com.br",
  whatsapp: "+55 31 97229-1029",
  whatsappUrl: "https://wa.me/5531972291029",
  instagram: "https://www.instagram.com/nuvemensino/",
  youtube: "https://www.youtube.com/@nuvemensino",
  clinica: "https://www.nuvemmedicina.com.br",
};

const AREAS = [
  "Gastroenterologia",
  "Motilidade digestiva",
  "Distúrbios da interação cérebro-intestino (DICI)",
  "Testes respiratórios (H₂, CH₄ e H₂S)",
  "Manometria esofágica e anorretal",
  "pHmetria e impedanciopHmetria",
  "Fisioterapia pélvica",
];

export function organizationJsonLd() {
  return {
    "@type": "EducationalOrganization",
    "@id": ORG_ID,
    name: "NU.V.E.M Ensino",
    url: APP_URL,
    logo: `${APP_URL}/logo.png`,
    description:
      "Cursos online e presenciais de gastroenterologia, motilidade digestiva, testes respiratórios e fisioterapia pélvica para profissionais de saúde. Gestão certificada ISO 9001.",
    email: CONTATO_ENSINO.email,
    address: {
      "@type": "PostalAddress",
      addressLocality: "Belo Horizonte",
      addressRegion: "MG",
      addressCountry: "BR",
    },
    contactPoint: [
      {
        "@type": "ContactPoint",
        contactType: "customer service",
        telephone: CONTATO_ENSINO.whatsapp,
        email: CONTATO_ENSINO.email,
        url: CONTATO_ENSINO.whatsappUrl,
        availableLanguage: ["Portuguese", "Spanish", "English"],
      },
    ],
    sameAs: [CONTATO_ENSINO.instagram, CONTATO_ENSINO.youtube],
    knowsAbout: AREAS,
    founder: [
      { "@type": "Person", name: "Vera Lúcia Ângelo Andrade" },
      { "@type": "Person", name: "Eliane Basques" },
    ],
  };
}

export function websiteJsonLd() {
  return {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    url: APP_URL,
    name: "NU.V.E.M Ensino",
    inLanguage: ["pt-BR", "en", "es"],
    publisher: { "@id": ORG_ID },
  };
}

/** @id estável da ficha de cada instrutor (âncora na página de instrutores). */
export const personId = (slug: string) => `${APP_URL}/instrutores#${slug}`;

const absoluta = (u: string | null | undefined) =>
  !u ? undefined : /^https?:\/\//.test(u) ? u : `${APP_URL}${u.startsWith("/") ? "" : "/"}${u}`;

export function personJsonLd(p: {
  slug: string;
  name: string | null;
  title?: string | null;
  crm?: string | null;
  rqe?: string | null;
  bio?: string | null;
  photo?: string | null;
  instagram?: string | null;
  linkedin?: string | null;
}) {
  const registro = [p.crm?.trim(), p.rqe?.trim()].filter(Boolean).join(" · ");
  const sameAs = [p.instagram, p.linkedin].filter((u): u is string => !!u && /^https?:\/\//.test(u));
  return {
    "@type": "Person",
    "@id": personId(p.slug),
    name: p.name ?? p.slug,
    ...(p.title ? { jobTitle: p.title } : {}),
    ...(registro ? { identifier: registro } : {}),
    ...(p.bio ? { description: p.bio.replace(/\s+/g, " ").trim() } : {}),
    ...(absoluta(p.photo) ? { image: absoluta(p.photo) } : {}),
    ...(sameAs.length ? { sameAs } : {}),
    worksFor: { "@id": ORG_ID },
  };
}

const INICIO: Record<Locale, string> = { pt: "Início", en: "Home", es: "Inicio" };
const RAIZ: Record<Locale, string> = { pt: "/", en: "/en/", es: "/es/" };

/** Caminho da página (Início › …). `itens` vem sem o Início. */
export function breadcrumbJsonLd(locale: string, itens: { name: string; path: string }[]) {
  const l = asLocale(locale);
  const todos = [{ name: INICIO[l], path: RAIZ[l] }, ...itens];
  return {
    "@type": "BreadcrumbList",
    itemListElement: todos.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: `${APP_URL}${it.path === "/" ? "" : it.path}`,
    })),
  };
}

/** Embrulha um ou mais nós num documento JSON-LD. */
export function jsonLdGraph(...nos: object[]) {
  return JSON.stringify({ "@context": "https://schema.org", "@graph": nos });
}
