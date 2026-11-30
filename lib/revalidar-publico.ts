import { revalidatePath } from "next/cache";
import { routing } from "@/i18n/routing";

/**
 * As páginas públicas moram em app/[locale]/(public)/... e o middleware do
 * next-intl reescreve "/cursos/x" para "/pt/cursos/x". O revalidatePath precisa
 * do caminho real (com o idioma), senão a página só muda quando o cache vence
 * sozinho (5 min nos cursos, 1 h na home).
 */
function emTodosOsIdiomas(caminho: string) {
  for (const locale of routing.locales) {
    revalidatePath(`/${locale}${caminho === "/" ? "" : caminho}`);
  }
}

/** Página do curso, lista de cursos e home (que mostra os cards). */
export function revalidarCursoPublico(...slugs: string[]) {
  for (const slug of new Set(slugs)) emTodosOsIdiomas(`/cursos/${slug}`);
  emTodosOsIdiomas("/cursos");
  emTodosOsIdiomas("/");
}

/** Todas as páginas públicas de curso de uma vez (ex.: mudou um instrutor). */
export function revalidarTodosOsCursosPublicos() {
  revalidatePath("/[locale]/cursos/[slug]", "page");
  emTodosOsIdiomas("/cursos");
  emTodosOsIdiomas("/");
}

/** Outra página pública qualquer, ex.: "/instrutores", "/sobre". */
export function revalidarPaginaPublica(caminho: string) {
  emTodosOsIdiomas(caminho);
}
