import type { Metadata } from "next";
import Image from "next/image";
import { ExternalLink } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import Convite from "@/components/site/Convite";
import { BuyBookLink } from "@/components/BuyBookLink";
import { LaunchBanner } from "@/components/LaunchBanner";
import { books, type Book } from "@/lib/livros";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "books.meta" });
  return {
    title: t("title"),
    description: t("description"),
    alternates: {
      canonical: locale === "en" ? "/en/books" : locale === "es" ? "/es/libros" : "/livros",
      languages: {
        pt: "/livros",
        en: "/en/books",
        es: "/es/libros",
        "x-default": "/livros",
      },
    },
    openGraph: {
      title: t("title"),
      description: t("description"),
      url: locale === "en" ? "/en/books" : locale === "es" ? "/es/libros" : "/livros",
      locale: locale === "en" ? "en_US" : locale === "es" ? "es_ES" : "pt_BR",
    },
  };
}

const RUBIO_SEARCH_URL = "https://www.rubio.com.br/busca?q=Andrade%2C+Vera+L%C3%BAcia+%C3%82ngelo";

type BookLabels = {
  buy: string;
  role: (book: Book) => string | null;
  coverAlt: (book: Book) => string;
};

function BookCard({ book, labels }: { book: Book; labels: BookLabels }) {
  const role = labels.role(book);
  return (
    <li>
      {book.cover && (
        <Image src={book.cover} alt={labels.coverAlt(book)} width={210} height={300} sizes="(min-width: 640px) 170px, 118px" />
      )}
      <div>
        <h3>{book.title}</h3>
        {role && <p>{role}</p>}
        <BuyBookLink href={book.href} title={book.title} className="ab-botao">
          {labels.buy}
          <ExternalLink aria-hidden="true" />
        </BuyBookLink>
      </div>
    </li>
  );
}

// O rodapé lista os cursos publicados; a página é refeita no máximo uma vez por hora.
export const revalidate = 3600;

export default async function LivrosPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "books" });

  // "A e B" / "A and B" / "A y B", conforme o idioma.
  const listFormat = new Intl.ListFormat(locale, { style: "long", type: "conjunction" });
  const labels: BookLabels = {
    buy: t("buyButton"),
    role: (book) => {
      const names = book.coauthors?.length ? listFormat.format(book.coauthors) : null;
      if (book.organizer && names) return t("roles.organizerWith", { names });
      if (book.organizer) return t("roles.organizer");
      if (names) return t("roles.with", { names });
      return null;
    },
    coverAlt: (book) => t("coverAlt", { title: book.coverTitle ?? book.title }),
  };

  const soloBooks = books.filter((b) => b.solo);
  const coBooks = books.filter((b) => !b.solo);

  return (
    <div>
      <section className="in-parte pg pg-curta">
        <div className="in-caixa">
          <header className="pg-topo">
            <p className="in-selo">{t("hero.badge")}</p>
            <h1>{t("hero.title")}</h1>
            <p>{t("hero.description")}</p>
          </header>
        </div>
      </section>

      <LaunchBanner locale={locale} />

      <section className="in-parte lv">
        <div className="in-caixa">
          <h2>{t("soloLabel")}</h2>
          <ul>
            {soloBooks.map((book) => <BookCard key={book.href + book.title} book={book} labels={labels} />)}
          </ul>
          <h2>{t("coLabel")}</h2>
          <ul>
            {coBooks.map((book) => <BookCard key={book.href + book.title} book={book} labels={labels} />)}
          </ul>
          <p className="lv-aviso">{t("disclaimer")}</p>
          <a href={RUBIO_SEARCH_URL} target="_blank" rel="noopener noreferrer" className="in-link">
            {t("seeAllLink")}
          </a>
        </div>
      </section>

      <Convite titulo={t("cta.title")} texto={t("cta.description")} botao={t("cta.button")} />
    </div>
  );
}
