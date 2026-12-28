"use client";

import { useState } from "react";
import { Share2 } from "lucide-react";
import { useTranslations } from "next-intl";

export default function ShareButton({ title, url }: { title: string; url: string }) {
  const t = useTranslations("coursePage");
  const [copiado, setCopiado] = useState(false);

  async function handleShare() {
    if (navigator.share) {
      await navigator.share({ title, url }).catch(() => {});
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    } catch {}
  }

  return (
    <button type="button" onClick={handleShare}>
      <Share2 aria-hidden="true" />
      <span aria-live="polite">{copiado ? t("linkCopied") : t("share")}</span>
    </button>
  );
}
