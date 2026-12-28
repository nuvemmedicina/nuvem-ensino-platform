import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import Documento from "@/components/site/Documento";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "privacy" });
  return {
    title: t("title"),
    description: t("lastUpdated"),
    alternates: {
      canonical: locale === "en" ? "/en/privacy" : locale === "es" ? "/es/privacidad" : "/privacidade",
      languages: {
        pt: "/privacidade",
        en: "/en/privacy",
        es: "/es/privacidad",
        "x-default": "/privacidade",
      },
    },
  };
}

// O rodapé lista os cursos publicados; a página é refeita no máximo uma vez por hora.
export const revalidate = 3600;

export default async function PrivacidadePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "privacy" });
  const sections = t.raw("sections") as { title: string; text: string }[];

  return <Documento titulo={t("title")} atualizado={t("lastUpdated")} partes={sections} />;
}
