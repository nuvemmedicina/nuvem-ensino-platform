"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { EnrollmentCard, EnrollmentRow, STATUS, ehGratuita, type Matricula } from "./EnrollmentRow";

const POR_PAGINA = 50;

const ABAS = [
  { id: "all", label: "Todas" },
  { id: "ACTIVE", label: "Ativas" },
  { id: "PENDING", label: "Aguardando" },
  { id: "COMPLETED", label: "Concluídas" },
  { id: "CANCELLED", label: "Canceladas" },
] as const;

const campo =
  "w-full min-w-0 text-sm px-3 py-2 rounded-xl border border-border bg-white text-foreground focus:outline-none focus:border-primary/50";

function semAcento(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

export function EnrollmentTable({
  enrollments,
  dateLocale,
  courses,
}: {
  enrollments: Matricula[];
  dateLocale: string;
  courses: { id: string; title: string }[];
}) {
  const [courseFilter, setCourseFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [paymentTypeFilter, setPaymentTypeFilter] = useState("all");
  const [busca, setBusca] = useState("");
  const [limite, setLimite] = useState(POR_PAGINA);

  const fmtData = useMemo(() => {
    const f = new Intl.DateTimeFormat(dateLocale, { day: "2-digit", month: "2-digit", year: "numeric" });
    return (iso: string) => f.format(new Date(iso));
  }, [dateLocale]);

  // Contagem por situação respeitando os outros filtros (curso, tipo, busca).
  const base = useMemo(() => {
    const q = semAcento(busca.trim());
    return enrollments.filter((e) => {
      if (courseFilter !== "all" && e.courseId !== courseFilter) return false;
      const gratuita = ehGratuita(e);
      if (paymentTypeFilter === "free" && !gratuita) return false;
      if (paymentTypeFilter === "paid" && gratuita) return false;
      if (q) {
        const alvo = semAcento(
          [e.user.name, e.user.email, e.user.phone, e.course.title, e.payment?.couponCode].filter(Boolean).join(" "),
        );
        if (!alvo.includes(q)) return false;
      }
      return true;
    });
  }, [enrollments, courseFilter, paymentTypeFilter, busca]);

  const contagem = useMemo(() => {
    const c: Record<string, number> = { all: base.length };
    for (const e of base) c[e.status] = (c[e.status] ?? 0) + 1;
    return c;
  }, [base]);

  const filtered = statusFilter === "all" ? base : base.filter((e) => e.status === statusFilter);
  const visiveis = filtered.slice(0, limite);

  // Situações fora das abas (reembolsada, suspensa) aparecem só se existirem.
  const abas = [
    ...ABAS,
    ...(["REFUNDED", "SUSPENDED"] as const)
      .filter((s) => (contagem[s] ?? 0) > 0 || statusFilter === s)
      .map((s) => ({ id: s, label: STATUS[s].label + "s" })),
  ];

  function mudar<T>(set: (v: T) => void) {
    return (v: T) => {
      set(v);
      setLimite(POR_PAGINA);
    };
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Situação */}
      <div className="flex flex-wrap gap-1.5">
        {abas.map((a) => {
          const ativa = statusFilter === a.id;
          return (
            <button
              key={a.id}
              onClick={() => mudar(setStatusFilter)(a.id)}
              className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg transition-colors ${
                ativa ? "bg-primary text-white" : "text-muted hover:text-foreground bg-white border border-border"
              }`}
            >
              {a.label}
              <span className={`tabular-nums ${ativa ? "text-white/80" : "text-muted/70"}`}>{contagem[a.id] ?? 0}</span>
            </button>
          );
        })}
      </div>

      {/* Busca e filtros */}
      <div className="grid grid-cols-2 lg:grid-cols-[1fr_minmax(0,18rem)_auto] gap-2">
        <label className="relative col-span-2 lg:col-span-1">
          <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <span className="sr-only">Buscar</span>
          <input
            type="search"
            value={busca}
            onChange={(ev) => mudar(setBusca)(ev.target.value)}
            placeholder="Buscar aluno, e-mail, curso ou cupom"
            className={`${campo} pl-9 placeholder:text-muted/60`}
          />
        </label>
        <select value={courseFilter} onChange={(ev) => mudar(setCourseFilter)(ev.target.value)} className={campo} aria-label="Curso">
          <option value="all">Todos os cursos</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>{c.title}</option>
          ))}
        </select>
        <select value={paymentTypeFilter} onChange={(ev) => mudar(setPaymentTypeFilter)(ev.target.value)} className={campo} aria-label="Tipo">
          <option value="all">Pagas e gratuitas</option>
          <option value="paid">Somente pagas</option>
          <option value="free">Somente gratuitas</option>
        </select>
      </div>

      <p className="text-xs text-muted">
        {filtered.length} matrícula{filtered.length !== 1 ? "s" : ""}
        {filtered.length > visiveis.length && ` · mostrando ${visiveis.length}`}
      </p>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-border text-center text-muted py-12 px-4 text-sm">
          Nenhuma matrícula encontrada para os filtros selecionados.
        </div>
      ) : (
        <>
          {/* Celular */}
          <ul className="md:hidden flex flex-col gap-3">
            {visiveis.map((e) => (
              <EnrollmentCard key={e.id} enrollment={e} fmtData={fmtData} />
            ))}
          </ul>

          {/* Computador */}
          <div className="hidden md:block bg-white rounded-2xl border border-border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-background/50">
                    {["Aluno", "Curso", "Data", "Pagamento", "Situação", ""].map((h, i) => (
                      <th key={i} className="text-left text-xs font-semibold text-muted px-4 py-3">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {visiveis.map((e) => (
                    <EnrollmentRow key={e.id} enrollment={e} fmtData={fmtData} />
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {filtered.length > visiveis.length && (
            <button
              onClick={() => setLimite((l) => l + POR_PAGINA)}
              className="self-center text-sm font-semibold text-primary px-4 py-2 rounded-xl border border-border bg-white hover:bg-background"
            >
              Mostrar mais {Math.min(POR_PAGINA, filtered.length - visiveis.length)}
            </button>
          )}
        </>
      )}
    </div>
  );
}
