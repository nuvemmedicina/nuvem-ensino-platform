import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { books } from "@/lib/livros";
import type { LiveDaHome } from "@/lib/live-da-home";

/** Gravação da live e livros da Dra. Vera, lado a lado. */
export default async function Conteudo({ locale, live }: { locale: string; live: LiveDaHome }) {
  const [t, tl, tn] = await Promise.all([
    getTranslations({ locale, namespace: "home" }),
    getTranslations({ locale, namespace: "books" }),
    getTranslations({ locale, namespace: "nav" }),
  ]);

  return (
    <section className="in-parte in-conteudo">
      <div className="in-caixa">
        {live.tipo === "gravacao" && (
          <div className="in-live">
            <div className="in-live-foto">
              <Image src="/instructors/dra-vera-angelo-live.webp" alt="Dra. Vera Ângelo" fill sizes="(min-width: 1000px) 240px, 100vw" />
            </div>
            <div>
              <p className="in-selo">{live.selo}</p>
              <h2>{live.titulo}</h2>
              <p>{live.texto}</p>
              <a href={live.botao.href} target="_blank" rel="noopener noreferrer" className="ab-botao">
                {live.botao.rotulo}
                <span className="sr-only"> ({tn("newTab")})</span>
              </a>
              <Link href={{ pathname: "/cursos/[slug]", params: { slug: live.curso.slug } }} className="in-link">
                {live.curso.rotulo}
              </Link>
            </div>
          </div>
        )}
        <div className="in-livros">
          <p className="in-selo">{tl("hero.badge")}</p>
          <h2>{tl("hero.title")}</h2>
          <ul>
            {books.slice(0, 4).map((livro) => (
              <li key={livro.title}>
                <Image src={livro.cover!} alt={tl("coverAlt", { title: livro.coverTitle ?? livro.title })} width={210} height={300} sizes="(min-width: 700px) 150px, 40vw" />
              </li>
            ))}
          </ul>
          <Link href="/livros" className="in-link" aria-label={`${t("featured.viewAll")}: ${tl("hero.title")}`}>
            {t("featured.viewAll")}
          </Link>
        </div>
      </div>
    </section>
  );
}
