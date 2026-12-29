"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Vídeo da nuvem em 3D, sem som e em volta contínua. A imagem parada aparece
 * primeiro; o vídeo só é baixado depois que a página abre, e não é baixado para
 * quem pede menos movimento ou economia de dados. Para quando sai da tela.
 * Com soNoComputador, a imagem também não é baixada no celular.
 */
export default function VideoDaNuvem({ pausar, continuar, soNoComputador = false }: { pausar: string; continuar: string; soNoComputador?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const parado = useRef(false);
  const [estado, setEstado] = useState<"imagem" | "anda" | "parado">("imagem");

  useEffect(() => {
    const v = ref.current;
    const conexao = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (!v || conexao?.saveData || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let olho: IntersectionObserver | undefined;
    const comeca = () => {
      v.src = matchMedia("(max-width: 899.98px)").matches ? "/abertura/nuvem-3d-celular.mp4" : "/abertura/nuvem-3d.mp4";
      olho = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) v.pause();
        else if (!parado.current) v.play().then(() => setEstado("anda"), () => {});
      });
      olho.observe(v);
    };
    if (document.readyState === "complete") comeca();
    else addEventListener("load", comeca, { once: true });
    return () => {
      removeEventListener("load", comeca);
      olho?.disconnect();
    };
  }, []);

  const trocar = () => {
    const v = ref.current;
    if (!v) return;
    parado.current = !parado.current;
    if (parado.current) v.pause();
    else v.play().catch(() => {});
    setEstado(parado.current ? "parado" : "anda");
  };

  const imagem = (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/abertura/nuvem-3d.webp" alt="" width={1040} height={720} fetchPriority="high" />
  );

  return (
    <>
      {soNoComputador ? (
        <picture>
          <source media="(max-width: 899.98px)" srcSet="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" />
          {imagem}
        </picture>
      ) : (
        imagem
      )}
      <video ref={ref} muted loop playsInline preload="none" width={1040} height={720} aria-hidden="true" tabIndex={-1} data-visivel={estado !== "imagem"} />
      {estado !== "imagem" && (
        <button type="button" className="ab-pausa" onClick={trocar} aria-label={estado === "anda" ? pausar : continuar}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {estado === "anda" ? <path d="M9 7v10M15 7v10" /> : <path d="M9.5 7v10l7.5-5Z" fill="currentColor" />}
          </svg>
        </button>
      )}
    </>
  );
}
