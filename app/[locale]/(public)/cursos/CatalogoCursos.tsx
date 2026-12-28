"use client";

import { Suspense } from "react";
import NativeLink from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { useTranslations } from "next-intl";
import CartaoCurso, { type DadosCartao } from "@/components/site/CartaoCurso";
import { mostraNumeroDeVagas } from "@/lib/vagasExibicao";

/**
 * Catálogo de /cursos com os filtros aplicados no navegador.
 *
 * Antes a página lia os filtros da URL no servidor, e isso obrigava a Vercel a
 * montar a página de novo a cada visita (foi a 2ª rota que mais gastou CPU e
 * levou o site a ser pausado em 20/11/2026). Agora o servidor entrega a lista
 * completa de cursos publicados, guardada em cache, e o filtro acontece aqui.
 */

export type CursoCatalogo = {
  slug: string;
  category: string;
  price: number;
  oferta: DadosCartao["oferta"];
  hours: number;
  totalSeats: number | null;
  reservedSeats: number | null;
  thumbnailUrl: string | null;
  instructorName: string | null;
  instructorSlug: string;
  tags: { slug: string; name: string }[];
  title: string;
  shortDesc: string | null;
  description: string;
  /** Título e descrição em português, que é onde a busca procurava antes */
  buscaPt: string;
};

type Opcao = { slug: string; name: string };

type Props = {
  cursos: CursoCatalogo[];
  tags: Opcao[];
  instrutores: Opcao[];
  coursesBase: string;
};

type Filtros = {
  categoria: string;
  tagSlug: string;
  instructorSlug: string;
  precoMax?: number;
  busca: string;
};

const SEM_FILTRO: Filtros = { categoria: "", tagSlug: "", instructorSlug: "", busca: "" };

export default function CatalogoCursos(props: Props) {
  // Sem o Suspense, ler a URL tiraria a página do cache. O fallback é a lista
  // sem filtro, que é o que buscadores e quem chega sem filtro precisam ver.
  return (
    <Suspense fallback={<Catalogo {...props} filtros={SEM_FILTRO} />}>
      <CatalogoComFiltrosDaUrl {...props} />
    </Suspense>
  );
}

function CatalogoComFiltrosDaUrl(props: Props) {
  const sp = useSearchParams();
  const precoMax = sp.get("precoMax");
  const filtros: Filtros = {
    categoria: sp.get("categoria") ?? "",
    tagSlug: sp.get("especialidade") ?? "",
    instructorSlug: sp.get("instrutor") ?? "",
    precoMax: precoMax ? Number(precoMax) : undefined,
    busca: (sp.get("busca") ?? "").toLowerCase(),
  };
  return <Catalogo {...props} filtros={filtros} />;
}

function Catalogo({ cursos, tags, instrutores, coursesBase, filtros }: Props & { filtros: Filtros }) {
  const t = useTranslations("courses");
  const tp = useTranslations("coursePage");
  const th = useTranslations("home");
  const rota = useRouter();
  const { categoria, tagSlug, instructorSlug, precoMax, busca } = filtros;

  const categoriaEnum = categoria.toUpperCase().replace(/-/g, "_");
  const courses = cursos.filter(
    (c) =>
      (!categoriaEnum || c.category === categoriaEnum) &&
      (!tagSlug || c.tags.some((tg) => tg.slug === tagSlug)) &&
      (!instructorSlug || c.instructorSlug === instructorSlug) &&
      (precoMax === undefined || Number.isNaN(precoMax) || c.price <= precoMax) &&
      (!busca || c.buscaPt.includes(busca)),
  );

  function buildUrl(overrides: Record<string, string>) {
    const next: Record<string, string> = {
      ...(categoria && { categoria }),
      ...(tagSlug && { especialidade: tagSlug }),
      ...(instructorSlug && { instrutor: instructorSlug }),
      ...(busca && { busca }),
      ...overrides,
    };
    // Remove empty-string values (e.g. clearing a filter)
    for (const key of Object.keys(next)) {
      if (next[key] === "") delete next[key];
    }
    const q = new URLSearchParams(next).toString();
    return `${coursesBase}${q ? `?${q}` : ""}`;
  }

  const ir = (campo: string, valor: string) => rota.push(buildUrl({ [campo]: valor }), { scroll: false });
  const temFiltro = Boolean(categoria || tagSlug || instructorSlug || busca || precoMax !== undefined);

  function vagas(c: CursoCatalogo) {
    if (c.totalSeats === null) return null;
    const livres = c.totalSeats - (c.reservedSeats ?? 0);
    if (livres <= 0) return tp("soldOut");
    if (!mostraNumeroDeVagas(c.slug)) return tp("limitedSeats");
    return livres === 1 ? tp("availableSeats", { count: livres }) : tp("availableSeatsPlural", { count: livres });
  }

  const escolhas = [
    { campo: "especialidade", nome: t("filters.specialty"), todos: t("filters.allSpecialties"), valor: tagSlug, opcoes: tags },
    { campo: "instrutor", nome: t("filters.instructor"), todos: t("filters.allInstructors"), valor: instructorSlug, opcoes: instrutores },
  ];

  return (
    <div>
      <section className="in-parte cl">
        <div className="in-caixa">
          <h1>{t("title")}</h1>
          <p className="cl-total" aria-live="polite">
            {t(courses.length === 1 ? "found" : "foundPlural", { count: courses.length })}
          </p>

          {/* Funciona também sem JavaScript: Enter na busca envia tudo pela URL */}
          <form
            method="GET"
            action={coursesBase}
            className="cl-filtros"
            aria-label={t("filters.title")}
            onSubmit={(e) => {
              e.preventDefault();
              ir("busca", String(new FormData(e.currentTarget).get("busca") ?? "").trim());
            }}
          >
            <div className="cl-tipos" role="group" aria-label={t("filters.modality")}>
              {[
                { val: "", nome: t("filters.all") },
                { val: "online", nome: t("filters.online") },
                { val: "hands_on", nome: t("filters.handsOn") },
              ].map(({ val, nome }) => (
                <NativeLink
                  key={val}
                  href={buildUrl({ categoria: val })}
                  scroll={false}
                  aria-current={categoriaEnum === val.toUpperCase() ? "true" : undefined}
                >
                  {nome}
                </NativeLink>
              ))}
              {categoria && <input type="hidden" name="categoria" value={categoria} />}
            </div>

            {escolhas.map((e) => (
              <label key={e.campo}>
                <span>{e.nome}</span>
                <select name={e.campo} value={e.valor} onChange={(ev) => ir(e.campo, ev.target.value)}>
                  <option value="">{e.todos}</option>
                  {e.opcoes.map((o) => (
                    <option key={o.slug} value={o.slug}>{o.name}</option>
                  ))}
                </select>
              </label>
            ))}

            <label className="cl-busca">
              <span>{t("filters.search")}</span>
              <input key={busca} type="search" name="busca" defaultValue={busca} placeholder={t("filters.searchPlaceholder")} enterKeyHint="search" />
              <button type="submit" aria-label={t("filters.search")}>
                <Search aria-hidden="true" />
              </button>
            </label>

            {temFiltro && (
              <NativeLink href={coursesBase} scroll={false} className="in-link">
                {t("filters.clearFilters")}
              </NativeLink>
            )}
          </form>

          {courses.length === 0 ? (
            <div className="cl-vazio">
              <h2>{t("empty.title")}</h2>
              <p>
                {t("empty.description")} <NativeLink href={coursesBase}>{t("empty.viewAll")}</NativeLink>.
              </p>
            </div>
          ) : (
            <ul className="in-grade">
              {courses.map((c, i) => (
                <CartaoCurso
                  key={c.slug}
                  titulo="h2"
                  capaPrimeiro={i === 0}
                  textos={{ gratuito: th("featured.free"), saibaMais: t("card.learnMore") }}
                  curso={{
                    slug: c.slug,
                    titulo: c.title,
                    tipo: tp(`category.${c.category}`),
                    horas: t("card.training", { hours: c.hours }),
                    professor: c.instructorName,
                    capa: c.thumbnailUrl,
                    preco: c.price,
                    oferta: c.oferta,
                    resumo: c.shortDesc ?? c.description,
                    vagas: vagas(c),
                  }}
                />
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
