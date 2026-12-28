"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Toca o efeito das Modalidades cada vez que o ícone entra na tela. Sem
 * JavaScript, ou com "menos movimento" ligado, o desenho aparece pronto.
 */
export default function Ligacao({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    const icone = el?.querySelector("svg");
    if (!el || !icone || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const olho = new IntersectionObserver(
      ([e]) => {
        if (e.intersectionRatio >= 0.7) el.dataset.efeito = "toca";
        else if (!e.isIntersecting) el.dataset.efeito = "espera";
      },
      { threshold: [0, 0.7] },
    );
    olho.observe(icone);
    return () => olho.disconnect();
  }, []);

  return (
    <div ref={ref} className="in-ligacao">
      {children}
    </div>
  );
}
