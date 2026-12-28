import Image from "next/image";
import { ExternalLink } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { BuyBookLink } from "@/components/BuyBookLink";

// Faixa de lançamento de livro, usada na página inicial e em /livros. Sai do
// ar sozinha no fim de 01/12/2026 (horário de Brasília): as duas páginas são
// refeitas a cada hora (revalidate), então some na primeira atualização depois
// desse horário. Sem preço, desconto nem prazo na faixa: as condições da
// pré-venda ficam na página da Rubio. Os textos ficam em messages/*.json, em
// books.launch e books.coverAlt.
const LAUNCH_BOOK = {
  title: "Intolerâncias & Alergias Alimentares: da fisiopatologia à prática clínica",
  coverTitle: "Intolerâncias & Alergias Alimentares",
  href: "https://editorarubio.com.br/intolerancias",
  cover: "/books/intolerancias-alergias-alimentares.jpg",
  until: new Date("2026-12-02T00:00:00-03:00"),
};

// Fora do componente porque lê o relógio.
function launchIsActive(): boolean {
  return Date.now() < LAUNCH_BOOK.until.getTime();
}

export async function LaunchBanner({ locale }: { locale: string }) {
  if (!launchIsActive()) return null;
  const t = await getTranslations({ locale, namespace: "books" });
  const book = LAUNCH_BOOK;

  return (
    <section className="in-parte lv-lancamento">
      <div className="in-caixa">
        <Image src={book.cover} alt={t("coverAlt", { title: book.coverTitle })} width={210} height={300} sizes="160px" />
        <div>
          <p className="in-selo">{t("launch.badge")}</p>
          <h2>{book.title}</h2>
          <p>{t("launch.byline")}</p>
          <BuyBookLink href={book.href} title={book.title} className="ab-botao ab-botao-cheio">
            {t("launch.button")}
            <ExternalLink aria-hidden="true" />
          </BuyBookLink>
        </div>
      </div>
    </section>
  );
}
