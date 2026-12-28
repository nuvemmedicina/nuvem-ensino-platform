import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { prisma } from "@/lib/prisma";
import { localizedCourse } from "@/lib/i18n-content";
import { ofertaDoCartao } from "@/lib/oferta-do-cartao";
import CartaoCurso from "./CartaoCurso";

/**
 * Todos os cursos publicados, juntos. A grade se ajusta à quantidade (ver
 * .in-grade no site.css): nunca sobra espaço vazio no fim da linha.
 */
export default async function CursosDaHome({ locale }: { locale: string }) {
  const [t, tc, tp, cursos] = await Promise.all([
    getTranslations({ locale, namespace: "home" }),
    getTranslations({ locale, namespace: "courses" }),
    getTranslations({ locale, namespace: "coursePage" }),
    prisma.course.findMany({
      where: { status: "PUBLISHED" },
      select: {
        slug: true, category: true, price: true, hours: true, thumbnailUrl: true, externalCheckoutUrl: true,
        title: true, shortDesc: true, description: true,
        titleEn: true, shortDescEn: true, descriptionEn: true,
        titleEs: true, shortDescEs: true, descriptionEs: true,
        instructor: { select: { user: { select: { name: true } } } },
      },
      orderBy: { createdAt: "desc" },
      take: 9,
    }),
  ]);
  if (cursos.length === 0) return null;

  return (
    <section className="in-parte in-cursos">
      <div className="in-caixa">
        <div className="in-cabeca">
          <div>
            <h2>{tc("title")}</h2>
            <p>{t("modalities.subtitle")}</p>
          </div>
          <Link href="/cursos" className="in-link">{t("featured.viewAll")}</Link>
        </div>

        <ul className="in-grade">
          {cursos.map((curso) => (
            <CartaoCurso
              key={curso.slug}
              textos={{ gratuito: t("featured.free"), saibaMais: t("featured.learnMore") }}
              curso={{
                slug: curso.slug,
                titulo: localizedCourse(curso, locale).title,
                tipo: tp(`category.${curso.category}`),
                horas: tc("card.training", { hours: curso.hours }),
                professor: curso.instructor.user.name,
                capa: curso.thumbnailUrl,
                preco: Number(curso.price),
                oferta: ofertaDoCartao(curso, locale),
              }}
            />
          ))}
        </ul>
      </div>
    </section>
  );
}
