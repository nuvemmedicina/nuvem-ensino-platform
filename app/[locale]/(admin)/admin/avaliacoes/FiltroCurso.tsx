"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { Loader2 } from "lucide-react";

/** Escolher o curso já filtra — sem botão "Filtrar". */
export function FiltroCurso({ cursos, courseId }: { cursos: { id: string; title: string }[]; courseId?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pendente, iniciar] = useTransition();

  function mudar(id: string) {
    const p = new URLSearchParams(searchParams.toString());
    if (id) p.set("courseId", id);
    else p.delete("courseId");
    const qs = p.toString();
    iniciar(() => router.replace(qs ? `${pathname}?${qs}` : pathname));
  }

  return (
    <label className="relative block w-full sm:w-80">
      <span className="sr-only">Curso</span>
      <select
        value={courseId ?? ""}
        onChange={(e) => mudar(e.target.value)}
        className="w-full text-sm text-foreground bg-white border border-white rounded-full pl-4 pr-9 min-h-[44px] focus:outline-none"
      >
        <option value="">Todos os cursos</option>
        {cursos.map((c) => (
          <option key={c.id} value={c.id}>
            {c.title.length > 60 ? c.title.slice(0, 60) + "…" : c.title}
          </option>
        ))}
      </select>
      {pendente && <Loader2 className="w-4 h-4 animate-spin text-muted absolute right-8 top-1/2 -translate-y-1/2" aria-hidden="true" />}
    </label>
  );
}
