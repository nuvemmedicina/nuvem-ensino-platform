"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";

/**
 * Aula em vídeo que a página pública do curso mostra só a alunos matriculados.
 *
 * Fica fora do HTML da página para que ela possa ser guardada em cache: o
 * endereço do vídeo só chega ao navegador depois que /api/courses/[slug]/aula
 * confirma a matrícula de quem está logado.
 */
export default function AulaMatriculados({ slug, titulo }: { slug: string; titulo: string }) {
  const t = useTranslations("coursePage");
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    fetch(`/api/courses/${encodeURIComponent(slug)}/aula`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((dados: { url?: string } | null) => {
        if (ativo && dados?.url) setUrl(dados.url);
      })
      .catch(() => {});
    return () => {
      ativo = false;
    };
  }, [slug]);

  if (!url) return null;

  return (
    <section className="in-parte cp-aula">
      <div className="in-caixa">
        <h2>{t("enrolledOnly")}</h2>
        <iframe
          src={url}
          title={titulo}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    </section>
  );
}
