"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useRef, useTransition } from "react";
import { Search, Loader2 } from "lucide-react";

type Status = "ALL" | "SENT" | "FAILED";

const ABAS: { id: Status; label: string }[] = [
  { id: "ALL", label: "Todos" },
  { id: "SENT", label: "Entregues" },
  { id: "FAILED", label: "Falharam" },
];

const campo =
  "w-full min-w-0 text-sm px-3 py-2 rounded-xl border border-border bg-white text-foreground focus:outline-none focus:border-primary/50";

export function EmailFilters({
  contagens,
  tipos,
}: {
  contagens: Record<Status, number>;
  tipos: { kind: string; n: number }[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const q = searchParams.get("q") ?? "";
  const status = (searchParams.get("status") ?? "ALL") as Status;
  const tipo = searchParams.get("tipo") ?? "";

  function update(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value && value !== "ALL") params.set(key, value);
    else params.delete(key);
    const qs = params.toString();
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname));
  }

  // Espera a pessoa parar de digitar antes de buscar no servidor.
  function buscar(valor: string) {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => update("q", valor.trim()), 350);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-1.5">
        {ABAS.map((a) => {
          const ativa = status === a.id;
          const alerta = a.id === "FAILED" && contagens.FAILED > 0;
          return (
            <button
              key={a.id}
              onClick={() => update("status", a.id)}
              className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg transition-colors ${
                ativa
                  ? alerta ? "bg-red-600 text-white" : "bg-primary text-white"
                  : alerta
                    ? "bg-red-50 text-red-700 border border-red-200 hover:bg-red-100"
                    : "text-muted hover:text-foreground bg-white border border-border"
              }`}
            >
              {a.label}
              <span className={`tabular-nums ${ativa ? "text-white/80" : "opacity-70"}`}>{contagens[a.id]}</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,20rem)_minmax(0,16rem)] gap-2">
        <label className="relative">
          <span className="sr-only">Buscar por e-mail</span>
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted pointer-events-none" aria-hidden="true" />
          {isPending && (
            <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted animate-spin" aria-hidden="true" />
          )}
          <input
            type="search"
            defaultValue={q}
            placeholder="Buscar por e-mail do aluno"
            onChange={(e) => buscar(e.target.value)}
            className={`${campo} pl-9 pr-9 placeholder:text-muted/60`}
          />
        </label>
        <select value={tipo} onChange={(e) => update("tipo", e.target.value)} className={campo} aria-label="Tipo de e-mail">
          <option value="">Todos os tipos</option>
          {tipos.map((t) => (
            <option key={t.kind} value={t.kind}>
              {t.kind} ({t.n})
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
