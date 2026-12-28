import { breadcrumbJsonLd, jsonLdGraph } from "@/lib/seo";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ChevronRight } from "lucide-react";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "faq.meta" });
  return {
    title: t("title"),
    description: t("description"),
    alternates: {
      canonical: locale === "en" ? "/en/faq" : locale === "es" ? "/es/faq" : "/faq",
      languages: {
        pt: "/faq",
        en: "/en/faq",
        es: "/es/faq",
        "x-default": "/faq",
      },
    },
    openGraph: {
      title: `${t("title")} | NU.V.E.M Ensino`,
      description: t("description"),
      url: locale === "en" ? "/en/faq" : locale === "es" ? "/es/faq" : "/faq",
      locale: locale === "en" ? "en_US" : locale === "es" ? "es_ES" : "pt_BR",
    },
  };
}

// O rodapé lista os cursos publicados; a página é refeita no máximo uma vez por hora.
export const revalidate = 3600;

export default async function FaqPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "faq" });
  const perguntas = t.raw("items") as { q: string; a: string }[];
  const faqLd = {
    "@type": "FAQPage",
    mainEntity: perguntas.map((p) => ({
      "@type": "Question",
      name: p.q,
      acceptedAnswer: { "@type": "Answer", text: p.a },
    })),
  };
  const caminho = breadcrumbJsonLd(locale, [
    { name: t("title"), path: locale === "en" ? "/en/faq" : locale === "es" ? "/es/faq" : "/faq" },
  ]);

  return (
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdGraph(faqLd, caminho) }} />
      <section className="in-parte pg pg-perguntas">
        <div className="in-caixa">
          <header className="pg-topo">
            <p className="in-selo">{t("badge")}</p>
            <h1>{t("title")}</h1>
            <p>{t("stillHaveQuestions")}</p>
            <div className="ab-botoes">
              <a href="https://wa.me/5531972291029" target="_blank" rel="noopener noreferrer" className="ab-botao ab-botao-cheio">
                WhatsApp
              </a>
              <a href="mailto:cursos@nuvemensino.com.br" className="ab-botao">{t("sendEmail")}</a>
            </div>
          </header>
          <div className="cp-respostas">
            {perguntas.map(({ q, a }, i) => (
              <details key={q} open={i === 0}>
                <summary>
                  <span>{q}</span>
                  <ChevronRight aria-hidden="true" />
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
