import { ofertaAtiva, precoComOferta, rotuloDesconto } from "@/lib/ofertas";

/** Oferta ativa resumida para o cartão do curso. Só em português, como na página do curso. */
export function ofertaDoCartao(
  curso: { slug: string; price: unknown; externalCheckoutUrl: string | null },
  locale: string,
) {
  const oferta = locale === "pt" && !curso.externalCheckoutUrl ? ofertaAtiva(curso.slug) : null;
  if (!oferta) return null;
  return { selo: `${rotuloDesconto(oferta)} até ${oferta.fimLabel}`, preco: precoComOferta(Number(curso.price), oferta) };
}
