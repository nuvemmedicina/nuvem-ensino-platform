"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useLocale } from "next-intl";
import { Link } from "@/i18n/navigation";

/**
 * Botão de matrícula da página do curso. Quando o link do curso traz um cupom
 * (/cursos/x?cupom=Y), ele é repassado ao checkout, que o aplica sozinho.
 *
 * O cupom é lido no navegador porque a página do curso é estática (cache de
 * 5 min): ler searchParams no servidor a faria ser montada a cada visita.
 */
export default function BotaoCheckout({
  slug,
  cupomOferta,
  className,
  notaClassName,
  children,
}: {
  slug: string;
  /** Cupom da oferta em vigor (lib/ofertas.ts), usado quando o link não traz outro. */
  cupomOferta?: string;
  className: string;
  notaClassName: string;
  children: ReactNode;
}) {
  const locale = useLocale();
  const [cupomDoLink, setCupomDoLink] = useState<string | null>(null);

  useEffect(() => {
    const bruto = new URLSearchParams(window.location.search).get("cupom");
    const limpo = bruto?.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 40);
    if (limpo) setCupomDoLink(limpo);
  }, []);

  const cupom = cupomDoLink ?? cupomOferta;

  return (
    <>
      <Link
        href={{
          pathname: "/checkout/[slug]",
          params: { slug },
          ...(cupom ? { query: { cupom } } : {}),
        }}
        className={className}
      >
        {children}
      </Link>
      {cupomDoLink && (
        <p className={notaClassName}>
          {locale === "en" ? "Coupon " : "Cupom "}
          <strong>{cupomDoLink}</strong>
          {locale === "en"
            ? " will be applied at checkout."
            : locale === "es"
            ? " se aplicará en el pago."
            : " será aplicado no pagamento."}
        </p>
      )}
    </>
  );
}
