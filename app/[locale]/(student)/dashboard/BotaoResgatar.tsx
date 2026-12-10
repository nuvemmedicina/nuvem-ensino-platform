"use client";

import { useTransition } from "react";
import { Gift } from "lucide-react";
import { resgatarMedalhas } from "./certificados/actions";

/** Botão "Resgatar" de uma medalha (com `id`) ou de todas (sem `id`). */
export function BotaoResgatar({ id, rotulo, destaque = false }: { id?: string; rotulo: string; destaque?: boolean }) {
  const [pendente, iniciar] = useTransition();
  return (
    <button
      type="button"
      disabled={pendente}
      onClick={() => iniciar(() => resgatarMedalhas(id))}
      className={`inline-flex items-center justify-center gap-1.5 min-h-[36px] px-4 rounded-full font-sans text-xs font-semibold transition-colors disabled:opacity-60 ${
        destaque ? "bg-primary text-white hover:bg-primary/90" : "bg-amber-500 text-white hover:bg-amber-600"
      }`}
    >
      <Gift className="w-3.5 h-3.5" aria-hidden="true" />
      {pendente ? "…" : rotulo}
    </button>
  );
}
