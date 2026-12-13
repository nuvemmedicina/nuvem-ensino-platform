import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { prisma } from "@/lib/prisma";
import { localizedCourse } from "@/lib/i18n-content";

/**
 * Prévia do link de avaliação do curso.
 *
 * O link que a coordenação manda aos alunos é /dashboard/cursos/[slug]/avaliacao,
 * que exige login. O robô do WhatsApp (e de outros apps) não está logado, então
 * via a tela de login e mostrava a prévia genérica do site. O proxy.ts manda
 * esses robôs para esta página, que tem título, descrição e imagem próprios.
 * Quem abre /avaliar/[slug] no navegador vê um convite com o botão para avaliar.
 */

type Props = { params: Promise<{ slug: string; locale: string }> };

export const revalidate = 3600;

// Foto própria da prévia, quando houver; sem ela, vale a capa do curso.
const IMAGEM_POR_CURSO: Record<string, string> = {
  "testes-respiratorios-h2-ch4-h2s-teorico-pratico": "/og/avaliacao-testes-respiratorios.jpg",
};

async function buscarCurso(slug: string) {
  return prisma.course.findFirst({
    where: { slug, status: "PUBLISHED" },
    select: { slug: true, title: true, titleEs: true, titleEn: true, shortDesc: true, shortDescEs: true, shortDescEn: true, description: true, descriptionEs: true, descriptionEn: true, thumbnailUrl: true },
  });
}

// "Testes Respiratórios de H₂, CH₄ e H₂S | Curso online" → só o nome do curso
function nomeDoCurso(curso: NonNullable<Awaited<ReturnType<typeof buscarCurso>>>, locale: string) {
  return localizedCourse(curso, locale).title.split(" | ")[0].trim();
}

function linkDaAvaliacao(slug: string, locale: string) {
  return `${locale === "pt" ? "" : `/${locale}`}/dashboard/cursos/${slug}/avaliacao`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, locale } = await params;
  const curso = await buscarCurso(slug);
  if (!curso) return {};
  const t = await getTranslations({ locale, namespace: "previaAvaliacao" });

  const titulo = t("titulo", { curso: nomeDoCurso(curso, locale) });
  const descricao = t("descricao");
  const imagem = IMAGEM_POR_CURSO[slug] ?? curso.thumbnailUrl ?? undefined;

  return {
    title: titulo,
    description: descricao,
    robots: { index: false, follow: false },
    openGraph: {
      type: "website",
      siteName: "NU.V.E.M Ensino",
      title: titulo,
      description: descricao,
      url: linkDaAvaliacao(slug, locale),
      locale: locale === "en" ? "en_US" : locale === "es" ? "es_ES" : "pt_BR",
      ...(imagem ? { images: [{ url: imagem, width: 1200, height: 630, alt: titulo }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: titulo,
      description: descricao,
      ...(imagem ? { images: [imagem] } : {}),
    },
  };
}

export default async function PreviaAvaliacao({ params }: Props) {
  const { slug, locale } = await params;
  setRequestLocale(locale);
  const curso = await buscarCurso(slug);
  if (!curso) notFound();
  const t = await getTranslations({ locale, namespace: "previaAvaliacao" });

  const nome = nomeDoCurso(curso, locale);
  const fotoPropria = IMAGEM_POR_CURSO[slug];
  const imagem = fotoPropria ?? curso.thumbnailUrl;

  return (
    <section className="max-w-2xl mx-auto py-12 px-4">
      <div className="rounded-2xl border border-border bg-surface overflow-hidden">
        {imagem && (
          <div className="relative aspect-[1200/630] bg-canvas">
            <Image
              src={imagem}
              alt={fotoPropria ? t("imagemAlt") : nome}
              fill
              sizes="(max-width: 672px) 100vw, 672px"
              className="object-cover"
              priority
            />
          </div>
        )}
        <div className="p-6 sm:p-8 text-center">
          <p className="font-sans text-[11px] font-bold uppercase tracking-widest text-primary mb-2">{t("chamada")}</p>
          <h1 className="font-serif text-2xl font-medium text-foreground mb-3">{t("titulo", { curso: nome })}</h1>
          <p className="font-sans text-sm text-muted leading-relaxed mb-6">{t("descricao")}</p>
          <a
            href={linkDaAvaliacao(slug, locale)}
            className="inline-flex items-center justify-center font-sans text-base font-semibold px-7 py-3 rounded-full bg-primary text-white hover:bg-primary/90 transition-colors shadow-sm"
          >
            {t("botao")}
          </a>
          <p className="font-sans text-xs text-muted mt-3">{t("aviso")}</p>
        </div>
      </div>
    </section>
  );
}
