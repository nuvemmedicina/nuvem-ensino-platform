"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Loader2 } from "lucide-react";
import { salvarRanking } from "./actions";

/** Entrar no ranking com um apelido, trocar o apelido ou sair. */
export function RankingParticipar({ participa, apelido }: { participa: boolean; apelido: string | null }) {
  const t = useTranslations("novaArea.componentes.ranking");
  const [editando, setEditando] = useState(!participa);
  const [valor, setValor] = useState(apelido ?? "");
  const [erro, setErro] = useState("");
  const [pendente, iniciar] = useTransition();

  function salvar(ativo: boolean) {
    setErro("");
    iniciar(async () => {
      const r = await salvarRanking(ativo, valor);
      if (r.erro === "apelido") setErro(t("erroApelido"));
      else if (r.erro) setErro(t("erro"));
      else setEditando(!ativo);
    });
  }

  if (participa && !editando) {
    return (
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 font-sans text-sm">
        <span className="text-muted">{t("participando", { apelido: apelido ?? "" })}</span>
        <button type="button" onClick={() => setEditando(true)} className="text-primary hover:underline">
          {t("trocarApelido")}
        </button>
        <button type="button" onClick={() => salvar(false)} disabled={pendente} className="text-muted hover:underline disabled:opacity-50">
          {t("sair")}
        </button>
      </div>
    );
  }

  return (
    <div className="bg-background rounded-xl p-4 flex flex-col gap-3">
      {!participa && <p className="font-sans text-sm text-foreground">{t("convite")}</p>}
      <div className="flex flex-wrap gap-2">
        <input
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          maxLength={20}
          placeholder={t("apelidoPlaceholder")}
          aria-label={t("apelido")}
          className="flex-1 min-w-[12rem] px-3 py-2.5 rounded-lg border border-border bg-surface text-sm text-foreground placeholder:text-muted/50 focus:outline-none focus:border-primary/50"
        />
        <button
          type="button"
          onClick={() => salvar(true)}
          disabled={pendente || valor.trim().length < 2}
          className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-full bg-primary text-white font-sans text-sm font-semibold hover:bg-primary/90 disabled:opacity-50"
        >
          {pendente && <Loader2 className="w-4 h-4 animate-spin" />}
          {participa ? t("salvar") : t("entrar")}
        </button>
        {participa && (
          <button type="button" onClick={() => setEditando(false)} className="font-sans text-sm text-muted hover:underline px-2">
            {t("cancelar")}
          </button>
        )}
      </div>
      {erro && <p className="font-sans text-xs text-red-500">{erro}</p>}
      <p className="font-sans text-xs text-muted">{t("privacidade")}</p>
    </div>
  );
}
