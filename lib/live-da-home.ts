import { LIVE_DICI, liveDiciEncerrada } from "@/lib/live-dici";

export type LiveDaHome = {
  /** "convite": ainda vai acontecer. "gravacao": já está no YouTube. */
  tipo: "convite" | "gravacao";
  selo: string;
  titulo: string;
  texto: string;
  botao: { rotulo: string; href: string };
  curso: { rotulo: string; slug: string };
};

/**
 * Live em destaque na página inicial. Antes do horário dela, vira um aviso
 * logo depois da abertura; depois, a gravação aparece junto dos livros. Troca
 * sozinha, porque a página é refeita a cada hora.
 *
 * `t` vem de getTranslations({ namespace: "home" }). A live de novembro só
 * existe em português, como a página /live; EN e ES mostram a de julho.
 */
export function liveDaHome(t: (chave: string) => string, locale: string, agora = new Date()): LiveDaHome {
  const curso = { rotulo: t("heroCarousel.slide4.ctaSecondary"), slug: LIVE_DICI.courseSlug };
  if (locale !== "pt")
    return {
      tipo: "gravacao",
      selo: t("heroCarousel.slide4.badge"),
      titulo: `${t("heroCarousel.slide4.title")} ${t("heroCarousel.slide4.titleHighlight")}`,
      texto: t("heroCarousel.slide4.description"),
      botao: { rotulo: t("heroCarousel.slide4.cta"), href: "https://www.youtube.com/live/pXM8QzU5buI?si=wgwTDUn1vAqT5seB" },
      curso,
    };
  if (liveDiciEncerrada(agora))
    return {
      tipo: "gravacao",
      selo: "Gravação da live · Dra. Vera Ângelo",
      titulo: "Probióticos na prática clínica",
      texto:
        "Quando o probiótico tem evidência, por que a cepa importa e como indicar nos distúrbios intestinais. A gravação completa está no YouTube.",
      botao: { rotulo: "Assistir no YouTube", href: LIVE_DICI.gravacaoUrl },
      curso,
    };
  return {
    tipo: "convite",
    selo: `Live gratuita · ${LIVE_DICI.dataCurta}`,
    titulo: "Probióticos na prática clínica, com a Dra. Vera Ângelo",
    texto:
      "Ao vivo e gratuito: quando o probiótico tem evidência, por que a cepa importa e como indicar nos distúrbios intestinais.",
    botao: { rotulo: "Quero participar", href: "/live?utm_source=site&utm_medium=home&utm_campaign=dici-live" },
    curso,
  };
}
