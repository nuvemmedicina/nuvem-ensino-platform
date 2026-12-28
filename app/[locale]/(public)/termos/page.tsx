import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import Documento from "@/components/site/Documento";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "terms" });
  return {
    title: t("title"),
    description: t("lastUpdated"),
    alternates: {
      canonical: locale === "en" ? "/en/terms" : locale === "es" ? "/es/terminos" : "/termos",
      languages: {
        pt: "/termos",
        en: "/en/terms",
        es: "/es/terminos",
        "x-default": "/termos",
      },
    },
  };
}

// O rodapé lista os cursos publicados; a página é refeita no máximo uma vez por hora.
export const revalidate = 3600;

export default async function TermosPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "terms" });
  const sections = t.raw("sections") as { title: string; text: string }[];

  return (
    <Documento titulo={t("title")} atualizado={t("lastUpdated")} partes={sections}>
      <p className="cp-redes">
        <Link href="/privacidade" className="in-link">{t("privacyLink")}</Link>
        <Link href="/faq" className="in-link">{t("faqLink")}</Link>
      </p>
    </Documento>
  );
}
