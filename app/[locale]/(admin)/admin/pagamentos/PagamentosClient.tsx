"use client";

import { useMemo, useState } from "react";
import { CreditCard, RefreshCw, AlertTriangle, CheckCircle, Search, Ticket, Trophy, FileText } from "lucide-react";
import { CabecalhoAdmin, botaoCabecalho, botaoCabecalhoSecundario } from "@/components/admin/CabecalhoAdmin";

type Row = {
  id: string;
  asaasId: string | null;
  paymentStatus: string;
  enrollmentStatus: string;
  enrollmentId: string;
  amount: number;
  method: string;
  paidAt: string | null;
  createdAt: string;
  email: string;
  userName: string;
  course: string;
  divergent: boolean;
  nfseStatus: string | null;
  nfseNumber: string | null;
  nfsePdfUrl: string | null;
  nfseMotivo: string | null;
  cupom: string | null;
  pontosUsados: number;
};

// ── helpers ──────────────────────────────────────────────────────────────────

const NFSE_LABEL: Record<string, string> = {
  SCHEDULED: "Agendada",
  SYNCHRONIZED: "Enviada",
  AUTHORIZED: "Emitida",
  PROCESSING_CANCELLATION: "Cancelando",
  CANCELED: "Cancelada",
  CANCELLATION_DENIED: "Cancel. recusado",
  ERROR: "Erro",
};

function NotaFiscal({ r }: { r: Row }) {
  if (r.nfsePdfUrl) {
    return (
      <a href={r.nfsePdfUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-primary hover:underline">
        <FileText className="w-3.5 h-3.5" aria-hidden="true" />
        NF nº {r.nfseNumber ?? "—"}
      </a>
    );
  }
  if (!r.nfseStatus) return <span className="text-xs text-muted">—</span>;
  const erro = r.nfseStatus === "ERROR" || r.nfseStatus === "CANCELLATION_DENIED";
  const rotulo = <span className={`text-xs ${erro ? "text-red-600 font-semibold" : "text-muted"}`}>NF {NFSE_LABEL[r.nfseStatus] ?? r.nfseStatus}</span>;
  if (!erro || !r.nfseMotivo) return rotulo;
  return (
    <span className="inline-flex flex-col items-end md:items-start max-w-[16rem]" title={r.nfseMotivo}>
      {rotulo}
      <span className="text-[11px] leading-tight text-red-600/90 line-clamp-2 text-right md:text-left">{r.nfseMotivo}</span>
    </span>
  );
}

const fmtBRL = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
/** Valor curto para cima das barras: R$ 16,6 mil. */
const fmtCurto = (v: number) =>
  v >= 1000 ? `R$ ${(v / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil` : fmtBRL(v).replace(",00", "");
const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit", timeZone: "America/Sao_Paulo" });

const METHOD_LABEL: Record<string, string> = {
  ASAAS_CARD: "Cartão", ASAAS_PIX: "PIX", ASAAS_BOLETO: "Boleto", STRIPE: "Exterior", FREE: "Gratuito",
  CREDIT_CARD: "Cartão", PIX: "PIX", BOLETO: "Boleto",
};

const PAYMENT_MAP: Record<string, { label: string; color: string }> = {
  PAID:     { label: "Pago",      color: "bg-green-100 text-green-800" },
  PENDING:  { label: "Pendente",  color: "bg-yellow-100 text-yellow-800" },
  FAILED:   { label: "Falhou",    color: "bg-red-100 text-red-800" },
  REFUNDED: { label: "Reembolso", color: "bg-purple-100 text-purple-800" },
};

const ENROLLMENT_MAP: Record<string, { label: string; color: string }> = {
  ACTIVE:    { label: "Matrícula ativa",     color: "bg-green-100 text-green-800" },
  PENDING:   { label: "Matrícula pendente",  color: "bg-yellow-100 text-yellow-800" },
  CANCELLED: { label: "Matrícula cancelada", color: "bg-red-100 text-red-800" },
  SUSPENDED: { label: "Matrícula suspensa",  color: "bg-orange-100 text-orange-800" },
  REFUNDED:  { label: "Reembolso",           color: "bg-purple-100 text-purple-800" },
  COMPLETED: { label: "Concluída",           color: "bg-blue-100 text-blue-800" },
};

function Chip({ value, map }: { value: string; map: Record<string, { label: string; color: string }> }) {
  const c = map[value] ?? { label: value, color: "bg-gray-100 text-gray-700" };
  return <span className={`inline-block whitespace-nowrap text-[11px] font-semibold px-2 py-0.5 rounded-full ${c.color}`}>{c.label}</span>;
}

/** Cupom ou pontos de Conquistas usados no pagamento. */
function Desconto({ r }: { r: Row }) {
  if (r.cupom)
    return (
      <span className="inline-flex items-center gap-1 whitespace-nowrap text-[11px] font-semibold px-2 py-0.5 rounded-full bg-sky-50 text-sky-800 border border-sky-200">
        <Ticket className="w-3 h-3" aria-hidden="true" />
        {r.cupom}
      </span>
    );
  if (r.pontosUsados > 0)
    return (
      <span className="inline-flex items-center gap-1 whitespace-nowrap text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
        <Trophy className="w-3 h-3" aria-hidden="true" />
        {r.pontosUsados} pontos
      </span>
    );
  return null;
}

// ── KPI ──────────────────────────────────────────────────────────────────────

function KpiTile({ label, value, sub, accent, destaque }: { label: string; value: string; sub?: string; accent?: string; destaque?: boolean }) {
  return (
    <div className={`rounded-2xl border px-5 py-4 flex flex-col gap-0.5 ${destaque ? "bg-emerald-50 border-emerald-200" : "bg-white border-border"}`}>
      <span className="text-[11px] font-semibold uppercase tracking-widest text-muted">{label}</span>
      <span className={`text-xl sm:text-2xl font-bold tabular-nums whitespace-nowrap ${accent ?? "text-foreground"}`}>{value}</span>
      {sub && <span className="text-xs text-muted">{sub}</span>}
    </div>
  );
}

// ── Gráficos ─────────────────────────────────────────────────────────────────

type Bar = { label: string; value: number; color: string };

/** Colunas por mês, com o valor escrito em cima (no celular não há "passar o mouse"). */
function ReceitaMensal({ bars }: { bars: Bar[] }) {
  const max = Math.max(...bars.map((b) => b.value), 1);
  return (
    <div className="bg-white rounded-2xl border border-border p-5 flex flex-col gap-4">
      <span className="text-xs font-semibold text-muted uppercase tracking-wide">Receita mensal</span>
      <div className="flex items-end gap-2 sm:gap-4 h-44">
        {bars.map((b, i) => (
          <div key={b.label} className="flex-1 min-w-0 h-full flex flex-col items-center justify-end gap-1.5">
            <span className={`text-[10px] sm:text-xs font-semibold tabular-nums text-center leading-tight ${b.value ? "text-foreground" : "text-muted/60"}`}>
              {b.value ? fmtCurto(b.value) : "—"}
            </span>
            <div
              className="w-full max-w-14 rounded-t-lg"
              style={{
                height: `${Math.max(2, (b.value / max) * 100)}%`,
                backgroundColor: b.color,
                opacity: i === bars.length - 1 ? 1 : 0.8,
              }}
              title={`${b.label}: ${fmtBRL(b.value)}`}
            />
            <span className={`text-xs ${i === bars.length - 1 ? "font-semibold text-foreground" : "text-muted"}`}>{b.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Barras deitadas com o nome em cima, para caber o nome inteiro do curso. */
function Ranking({ bars, title }: { bars: Bar[]; title: string }) {
  const max = Math.max(...bars.map((b) => b.value), 1);
  const total = bars.reduce((s, b) => s + b.value, 0);
  return (
    <div className="bg-white rounded-2xl border border-border p-5 flex flex-col gap-4">
      <span className="text-xs font-semibold text-muted uppercase tracking-wide">{title}</span>
      {bars.length === 0 ? (
        <p className="text-sm text-muted">Sem pagamentos confirmados.</p>
      ) : (
        <div className="flex flex-col gap-3.5">
          {bars.map((b) => (
            <div key={b.label} className="flex flex-col gap-1.5">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-sm text-foreground line-clamp-2 min-w-0 [overflow-wrap:anywhere]">{b.label}</span>
                <span className="text-sm font-semibold text-foreground tabular-nums whitespace-nowrap">
                  {fmtBRL(b.value)}
                  <span className="text-xs font-normal text-muted"> · {Math.round((b.value / total) * 100)}%</span>
                </span>
              </div>
              <div className="h-2.5 bg-border/40 rounded-full overflow-hidden">
                <div className="h-full rounded-full" style={{ width: `${(b.value / max) * 100}%`, backgroundColor: b.color }} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

type Filtro = "all" | "paid" | "pending" | "divergent";

export function PagamentosClient({ rows, divergent }: { rows: Row[]; divergent: number }) {
  const [filter, setFilter] = useState<Filtro>("all");
  const [busca, setBusca] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ fixed: number; dryRun: boolean } | null>(null);

  // ── analytics ──────────────────────────────────────────────────────────────
  const paidRows = rows.filter((r) => r.paymentStatus === "PAID");
  const pendentes = rows.filter((r) => r.paymentStatus === "PENDING").length;
  const totalRevenue = paidRows.reduce((s, r) => s + r.amount, 0);
  const avgTicket = paidRows.length ? totalRevenue / paidRows.length : 0;

  // receita por mês (últimos 6 meses), pela data de pagamento quando houver
  const now = new Date();
  const monthBars: Bar[] = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = d.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "");
    const value = paidRows
      .filter((r) => (r.paidAt ?? r.createdAt).startsWith(key))
      .reduce((s, r) => s + r.amount, 0);
    return { label: label.charAt(0).toUpperCase() + label.slice(1), value, color: "#00475E" };
  });

  const METHOD_COLORS: Record<string, string> = { PIX: "#00475E", Cartão: "#F59E0B", Boleto: "#64748B", Exterior: "#6366F1" };
  const methodMap: Record<string, number> = {};
  paidRows.forEach((r) => {
    const label = METHOD_LABEL[r.method] ?? r.method;
    methodMap[label] = (methodMap[label] ?? 0) + r.amount;
  });
  const methodBars: Bar[] = Object.entries(methodMap)
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([label, value]) => ({ label, value, color: METHOD_COLORS[label] ?? "#94a3b8" }));

  const courseMap: Record<string, number> = {};
  paidRows.forEach((r) => { courseMap[r.course] = (courseMap[r.course] ?? 0) + r.amount; });
  const courseBars: Bar[] = Object.entries(courseMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([label, value], i) => ({ label, value, color: ["#00475E", "#005f7a", "#006d8f", "#007ba4", "#0089b9"][i] }));

  // ── reconcile ──────────────────────────────────────────────────────────────
  async function runReconcile(dryRun: boolean) {
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/admin/reconcile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dryRun }),
      });
      const data = await res.json();
      setResult({ fixed: data.fixed, dryRun });
      if (!dryRun) window.location.reload();
    } finally {
      setLoading(false);
    }
  }

  const displayed = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return rows.filter((r) => {
      if (filter === "divergent" && !r.divergent) return false;
      if (filter === "paid" && r.paymentStatus !== "PAID") return false;
      if (filter === "pending" && r.paymentStatus !== "PENDING") return false;
      if (!termo) return true;
      return [r.userName, r.email, r.course, r.cupom ?? ""].some((v) => v.toLowerCase().includes(termo));
    });
  }, [rows, filter, busca]);

  const abas: { id: Filtro; rotulo: string; n: number; ativa: string }[] = [
    { id: "all", rotulo: "Todos", n: rows.length, ativa: "bg-primary text-white" },
    { id: "paid", rotulo: "Pagos", n: paidRows.length, ativa: "bg-green-600 text-white" },
    { id: "pending", rotulo: "Pendentes", n: pendentes, ativa: "bg-amber-500 text-white" },
    { id: "divergent", rotulo: "Divergentes", n: divergent, ativa: "bg-orange-500 text-white" },
  ];

  return (
    <div className="flex flex-col gap-6">

      <CabecalhoAdmin
        titulo="Pagamentos"
        subtitulo="Pagamentos registrados e conciliação com o Asaas."
        icone={CreditCard}
        destaques={[
          { rotulo: "registros", valor: rows.length },
          divergent > 0
            ? { rotulo: "divergentes", valor: divergent, tom: "alerta" as const }
            : { rotulo: "divergências", valor: "nenhuma", tom: "ok" as const },
        ]}
        acoes={
          <>
            <button onClick={() => runReconcile(true)} disabled={loading} className={`${botaoCabecalhoSecundario} disabled:opacity-50`}>
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
              Verificar (simulação)
            </button>
            <button onClick={() => runReconcile(false)} disabled={loading} className={`${botaoCabecalho} disabled:opacity-50`}>
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
              Conciliar agora
            </button>
          </>
        }
      />

      {result && (
        <div className={`flex items-center gap-3 p-4 rounded-xl text-sm font-medium ${result.fixed === 0 ? "bg-green-50 text-green-800 border border-green-200" : "bg-amber-50 text-amber-800 border border-amber-200"}`}>
          {result.fixed === 0
            ? <><CheckCircle className="w-5 h-5 shrink-0" /> Nenhuma divergência encontrada.</>
            : result.dryRun
              ? <><AlertTriangle className="w-5 h-5 shrink-0" /> Simulação: {result.fixed} matrículas seriam corrigidas. Clique em &quot;Conciliar agora&quot; para aplicar.</>
              : <><CheckCircle className="w-5 h-5 shrink-0" /> {result.fixed} matrículas corrigidas com sucesso.</>}
        </div>
      )}

      {/* ── KPIs: dois por linha no celular ── */}
      <div className="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <KpiTile label="Total arrecadado" value={fmtBRL(totalRevenue)} sub={`${paidRows.length} pagamentos confirmados`} accent="text-emerald-700" destaque />
        <KpiTile label="Ticket médio" value={fmtBRL(avgTicket)} sub="por pagamento pago" />
        <KpiTile label="Aguardando" value={String(pendentes)} sub={`de ${rows.length} registros`} accent={pendentes ? "text-amber-600" : undefined} />
        <KpiTile
          label="Divergências"
          value={String(divergent)}
          sub={divergent === 0 ? "tudo conciliado" : "pago mas matrícula inativa"}
          accent={divergent > 0 ? "text-orange-600" : "text-green-600"}
        />
      </div>

      {/* ── Gráficos ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <ReceitaMensal bars={monthBars} />
        </div>
        <Ranking bars={methodBars} title="Por forma de pagamento" />
      </div>

      {courseBars.length > 0 && <Ranking bars={courseBars} title="Cursos que mais faturaram" />}

      {/* ── Busca e filtros ── */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex flex-wrap gap-1.5">
          {abas.map((a) => (
            <button
              key={a.id}
              onClick={() => setFilter(a.id)}
              className={`shrink-0 text-xs font-semibold px-3 py-2 rounded-lg transition-colors ${filter === a.id ? a.ativa : "text-muted hover:text-foreground bg-white border border-border"}`}
            >
              {a.rotulo} ({a.n})
            </button>
          ))}
        </div>
        <label className="relative sm:ml-auto sm:w-72">
          <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar aluno, e-mail, curso ou cupom"
            aria-label="Buscar pagamentos"
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-border text-sm text-foreground placeholder:text-muted/60 focus:outline-none focus:border-primary/50"
          />
        </label>
      </div>

      {displayed.length === 0 ? (
        <div className="bg-white rounded-2xl border border-border text-center text-muted py-12 text-sm">Nenhum registro encontrado</div>
      ) : (
        <>
          {/* ── Celular: um cartão por pagamento ── */}
          <ul className="md:hidden flex flex-col gap-3">
            {displayed.map((r) => (
              <li
                key={r.id}
                className={`rounded-2xl border p-4 flex flex-col gap-2 ${r.divergent ? "bg-orange-50 border-orange-200" : "bg-white border-border"}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground leading-tight">{r.userName || "—"}</p>
                    <p className="text-xs text-muted break-all">{r.email}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-base font-semibold text-foreground tabular-nums whitespace-nowrap">{fmtBRL(r.amount)}</p>
                    <p className="text-xs text-muted">{METHOD_LABEL[r.method] ?? r.method} · {fmtDate(r.createdAt)}</p>
                  </div>
                </div>
                <p className="text-xs text-muted line-clamp-2">{r.course}</p>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Chip value={r.paymentStatus} map={PAYMENT_MAP} />
                  <Chip value={r.enrollmentStatus} map={ENROLLMENT_MAP} />
                  <Desconto r={r} />
                  {r.divergent && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-orange-700">
                      <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" /> Divergente
                    </span>
                  )}
                  <span className="ml-auto"><NotaFiscal r={r} /></span>
                </div>
              </li>
            ))}
          </ul>

          {/* ── Computador: tabela ── */}
          <div className="hidden md:block bg-white rounded-2xl border border-border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-background/50">
                    <th className="text-left text-xs font-semibold text-muted px-4 py-3">Aluno</th>
                    <th className="text-left text-xs font-semibold text-muted px-4 py-3">Curso</th>
                    <th className="text-right text-xs font-semibold text-muted px-4 py-3">Valor</th>
                    <th className="text-left text-xs font-semibold text-muted px-4 py-3">Forma</th>
                    <th className="text-left text-xs font-semibold text-muted px-4 py-3">Situação</th>
                    <th className="text-left text-xs font-semibold text-muted px-4 py-3">Nota fiscal</th>
                    <th className="text-left text-xs font-semibold text-muted px-4 py-3">Data</th>
                  </tr>
                </thead>
                <tbody>
                  {displayed.map((r) => (
                    <tr key={r.id} className={`border-t border-border hover:bg-background/40 transition-colors ${r.divergent ? "bg-orange-50/60" : ""}`}>
                      <td className="px-4 py-3">
                        <div className="font-medium text-foreground text-xs">{r.userName || "—"}</div>
                        <div className="text-muted text-xs">{r.email}</div>
                      </td>
                      <td className="px-4 py-3 text-xs text-foreground max-w-[220px]">
                        <span className="line-clamp-2">{r.course}</span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="text-xs font-semibold text-foreground tabular-nums whitespace-nowrap">{fmtBRL(r.amount)}</div>
                        <div className="mt-1"><Desconto r={r} /></div>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted">{METHOD_LABEL[r.method] ?? r.method}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Chip value={r.paymentStatus} map={PAYMENT_MAP} />
                          <Chip value={r.enrollmentStatus} map={ENROLLMENT_MAP} />
                          {r.divergent && <AlertTriangle className="w-3.5 h-3.5 text-orange-500 shrink-0" aria-label="Divergente" />}
                        </div>
                      </td>
                      <td className="px-4 py-3"><NotaFiscal r={r} /></td>
                      <td className="px-4 py-3 text-xs text-muted whitespace-nowrap">{fmtDate(r.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
