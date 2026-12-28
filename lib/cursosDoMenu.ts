import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { localizedCourse } from "@/lib/i18n-content";

export type CursoDoMenu = { slug: string; titulo: string; online: boolean };

/** Cursos publicados, no idioma da página, para a lista do menu. */
export const cursosDoMenu = cache(async (locale: string): Promise<CursoDoMenu[]> => {
  const cursos = await prisma.course.findMany({
    where: { status: "PUBLISHED" },
    select: {
      slug: true, category: true,
      title: true, shortDesc: true, description: true,
      titleEn: true, shortDescEn: true, descriptionEn: true,
      titleEs: true, shortDescEs: true, descriptionEs: true,
    },
    orderBy: { createdAt: "desc" },
  });
  return cursos.map((c) => ({
    slug: c.slug,
    titulo: localizedCourse(c, locale).title,
    online: c.category === "ONLINE",
  }));
});
