"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Fila que corre de lado: dedo no celular, setas ou teclado no computador. Não
 * anda sozinha. Sem JavaScript, continua rolando com o dedo ou com a barra.
 */
export default function Carrossel({
  rotulo,
  anterior,
  proximo,
  children,
}: {
  rotulo: string;
  anterior: string;
  proximo: string;
  children: ReactNode;
}) {
  const raiz = useRef<HTMLDivElement>(null);
  const trilho = useRef<HTMLDivElement>(null);
  const volta = useRef<HTMLButtonElement>(null);
  const vai = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const r = raiz.current;
    const el = trilho.current;
    if (!r || !el) return;
    const medir = () => {
      const sobra = el.scrollWidth - el.clientWidth;
      r.dataset.corre = String(sobra > 4);
      r.style.setProperty("--parte", String(el.clientWidth / el.scrollWidth));
      r.style.setProperty("--onde", String(sobra > 0 ? el.scrollLeft / sobra : 0));
      volta.current?.setAttribute("aria-disabled", String(el.scrollLeft < 4));
      vai.current?.setAttribute("aria-disabled", String(el.scrollLeft > sobra - 4));
    };
    const obs = new ResizeObserver(medir);
    obs.observe(el);
    el.addEventListener("scroll", medir, { passive: true });
    return () => {
      obs.disconnect();
      el.removeEventListener("scroll", medir);
    };
  }, []);

  const correr = (lado: 1 | -1) => trilho.current?.scrollBy({ left: lado * trilho.current.clientWidth });
  const seta = (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="m9 5 7 7-7 7" />
    </svg>
  );

  return (
    <div ref={raiz} className="cr">
      <div ref={trilho} className="cr-trilho" role="region" aria-label={rotulo} tabIndex={0}>
        {children}
      </div>
      <div className="cr-pe">
        <span className="cr-linha" aria-hidden="true" />
        <button ref={volta} type="button" aria-label={anterior} aria-disabled="true" onClick={() => correr(-1)}>{seta}</button>
        <button ref={vai} type="button" aria-label={proximo} onClick={() => correr(1)}>{seta}</button>
      </div>
    </div>
  );
}
