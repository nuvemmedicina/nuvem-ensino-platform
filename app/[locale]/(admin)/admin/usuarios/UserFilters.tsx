"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useRef, useTransition } from "react";
import { Search, Loader2 } from "lucide-react";

type Aba = "ALL" | "STUDENT" | "INSTRUCTOR" | "EDITOR" | "ADMIN" | "SEM_ACESSO";

const ABAS: { id: Aba; label: string }[] = [
  { id: "ALL",        label: "Todos" },
  { id: "STUDENT",    label: "Alunos" },
  { id: "INSTRUCTOR", label: "Instrutores" },
  { id: "EDITOR",     label: "Editores" },
  { id: "ADMIN",      label: "Admins" },
  { id: "SEM_ACESSO", label: "Sem senha" },
];

export function UserFilters({ contagens }: { contagens: Record<Aba, number> }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const q = searchParams.get("q") ?? "";
  const atual: Aba = searchParams.get("acesso") === "sem"
    ? "SEM_ACESSO"
    : ((searchParams.get("role") as Aba | null) ?? "ALL");

  function navegar(mudar: (p: URLSearchParams) => void) {
    const params = new URLSearchParams(searchParams.toString());
    mudar(params);
    const qs = params.toString();
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname));
  }

  function escolherAba(aba: Aba) {
    navegar((p) => {
      p.delete("role");
      p.delete("acesso");
      if (aba === "SEM_ACESSO") p.set("acesso", "sem");
      else if (aba !== "ALL") p.set("role", aba);
    });
  }

  // Espera a pessoa parar de digitar antes de buscar no servidor.
  function buscar(valor: string) {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      navegar((p) => {
        if (valor.trim()) p.set("q", valor.trim());
        else p.delete("q");
      });
    }, 350);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-1.5">
        {ABAS.filter((a) => a.id !== "SEM_ACESSO" || contagens.SEM_ACESSO > 0 || atual === "SEM_ACESSO").map((a) => {
          const ativa = atual === a.id;
          const alerta = a.id === "SEM_ACESSO";
          return (
            <button
              key={a.id}
              onClick={() => escolherAba(a.id)}
              className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg transition-colors ${
                ativa
                  ? alerta ? "bg-amber-600 text-white" : "bg-primary text-white"
                  : alerta
                    ? "bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100"
                    : "text-muted hover:text-foreground bg-white border border-border"
              }`}
            >
              {a.label}
              <span className={`tabular-nums ${ativa ? "text-white/80" : "opacity-70"}`}>{contagens[a.id]}</span>
            </button>
          );
        })}
      </div>

      <label className="relative sm:max-w-sm">
        <span className="sr-only">Buscar</span>
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted pointer-events-none" aria-hidden="true" />
        {isPending && (
          <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted animate-spin" aria-hidden="true" />
        )}
        <input
          type="search"
          defaultValue={q}
          placeholder="Buscar por nome, e-mail ou telefone"
          onChange={(e) => buscar(e.target.value)}
          className="w-full pl-9 pr-9 py-2 rounded-xl bg-white border border-border text-sm text-foreground placeholder:text-muted/60 focus:outline-none focus:border-primary/50"
        />
      </label>
    </div>
  );
}
