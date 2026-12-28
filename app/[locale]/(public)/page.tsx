import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import Abertura from "@/components/site/Abertura";
import Conteudo from "@/components/site/Conteudo";
import CursosDaHome from "@/components/site/CursosDaHome";
import Modalidades from "@/components/site/Modalidades";
import Professores from "@/components/site/Professores";
import { LaunchBanner } from "@/components/LaunchBanner";
import { liveDaHome } from "@/lib/live-da-home";
import { jsonLdGraph, organizationJsonLd, websiteJsonLd } from "@/lib/seo";

// Refaz a página a cada hora: o convite da live vira gravação depois do
// horário dela (lib/live-da-home.ts) sem precisar de um novo deploy.
export const revalidate = 3600;

// Título da aba e do compartilhamento: descreve o que o site oferece, sem
// superlativo. O layout acrescenta " | NU.V.E.M Ensino".
const TITULO_HOME = {
  "pt": "Cursos de gastroenterologia e motilidade digestiva para profissionais de saúde",
  "en": "Gastroenterology and digestive motility courses for healthcare professionals",
  "es": "Cursos de gastroenterología y motilidad digestiva para profesionales de la salud"
};

const H1_HOME = {
  "pt": "NU.V.E.M Ensino: cursos de gastroenterologia e motilidade digestiva para profissionais de saúde",
  "en": "NU.V.E.M Ensino: gastroenterology and digestive motility courses for healthcare professionals",
  "es": "NU.V.E.M Ensino: cursos de gastroenterología y motilidad digestiva para profesionales de la salud"
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "home" });

  return {
    title: TITULO_HOME[locale as keyof typeof TITULO_HOME] ?? TITULO_HOME.pt,
    description:
      locale === "pt"
        ? "Plataforma de formação médica com cursos hands-on e online de Gastroenterologia, Motilidade Digestiva, Testes Respiratórios e Fisioterapia Pélvica. Certificação ISO 9001 em Belo Horizonte, MG."
        : locale === "en"
          ? "Medical education platform with hands-on and online courses in Gastroenterology, Digestive Motility, Breath Tests and Pelvic Physiotherapy. ISO 9001 certified in Belo Horizonte, MG."
          : "Plataforma de formación médica con cursos prácticos y en línea en Gastroenterología, Motilidad Digestiva, Pruebas Respiratorias y Fisioterapia Pélvica. Certificación ISO 9001 en Belo Horizonte, MG.",
    alternates: {
      canonical: locale === "en" ? "/en/" : locale === "es" ? "/es/" : "/",
      languages: { pt: "/", en: "/en/", es: "/es/", "x-default": "/" },
    },
    openGraph: {
      title: `${TITULO_HOME[locale as keyof typeof TITULO_HOME] ?? TITULO_HOME.pt} | NU.V.E.M Ensino`,
      description: t("hero.description"),
      url: locale === "en" ? "/en/" : locale === "es" ? "/es/" : "/",
      type: "website",
      locale: locale === "en" ? "en_US" : locale === "es" ? "es_ES" : "pt_BR",
    },
  };
}


export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "home" });

  const [tl, tc] = await Promise.all([
    getTranslations({ locale, namespace: "books" }),
    getTranslations({ locale, namespace: "contact" }),
  ]);
  const live = liveDaHome((chave) => t(chave), locale);

  return (
    <div className="in-pagina">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdGraph(organizationJsonLd(), websiteJsonLd()) }} />

      {/* Traz o único H1 da página */}
      <Abertura locale={locale} apresentacao={H1_HOME[locale as keyof typeof H1_HOME] ?? H1_HOME.pt} />

      {/* Campanha: só aparece enquanto a live não aconteceu */}
      {live.tipo === "convite" && (
        <aside className="in-aviso">
          <div className="in-caixa">
            <p>
              <b>{live.selo}</b> {live.titulo}
            </p>
            <a href={live.botao.href} className="ab-botao ab-botao-cheio">{live.botao.rotulo}</a>
          </div>
        </aside>
      )}

      <CursosDaHome locale={locale} />
      <Modalidades locale={locale} />
      <Professores locale={locale} />

      {/* Lançamento de livro: some sozinho depois do prazo */}
      <LaunchBanner locale={locale} />
      <Conteudo locale={locale} live={live} />

      <section className="in-convite">
        <div className="in-caixa">
          <div>
            <h2>{t("cta.title")}</h2>
            <p>{tl("cta.description")}</p>
          </div>
          <div className="ab-botoes">
            <Link href="/cursos" className="ab-botao ab-botao-cheio">{t("hero.cta")}</Link>
            <a href="https://wa.me/5531972291029" target="_blank" rel="noopener noreferrer" className="ab-botao">
              {tc("whatsappButton")}
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
