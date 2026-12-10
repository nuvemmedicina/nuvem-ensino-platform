"use client";

import { useMemo, useState, useTransition } from "react";
import { Plus, Pencil, Trash2, ToggleLeft, ToggleRight, X, Loader2, Check, ChevronDown, Search, Copy } from "lucide-react";
import { createCoupon, updateCoupon, toggleCoupon, deleteCoupon } from "./actions";

type CouponUsage = {
  courseTitle: string;
  courseSlug: string;
  usedAt: string;
};

type Coupon = {
  id: string;
  code: string;
  discountPct: number | null;
  discountFlat: string | null;
  maxUses: number | null;
  usesCount: number;
  expiresAt: string | null;
  active: boolean;
  courseId: string | null;
  createdAt: string;
  usages?: CouponUsage[];
};

type Situacao = "ativo" | "expirado" | "esgotado" | "desativado";

const SITUACAO: Record<Situacao, { label: string; aba: string; color: string }> = {
  ativo:      { label: "Válido",     aba: "Válidos",     color: "bg-emerald-50 text-emerald-800 border-emerald-200" },
  expirado:   { label: "Expirado",   aba: "Expirados",   color: "bg-slate-100 text-slate-600 border-slate-200" },
  esgotado:   { label: "Esgotado",   aba: "Esgotados",   color: "bg-amber-50 text-amber-800 border-amber-200" },
  desativado: { label: "Desativado", aba: "Desativados", color: "bg-red-50 text-red-700 border-red-200" },
};

const TZ = "America/Sao_Paulo";
const POR_PAGINA = 50;
const fmtBRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const fmtDia = new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric" });
const fmtDiaHora = new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, dateStyle: "short", timeStyle: "short" });
/** AAAA-MM-DD no horário de Brasília, para o campo de data. */
const fmtISO = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });

function situacao(c: Coupon, agora: number): Situacao {
  if (!c.active) return "desativado";
  if (c.expiresAt && new Date(c.expiresAt).getTime() <= agora) return "expirado";
  if (c.maxUses !== null && c.usesCount >= c.maxUses) return "esgotado";
  return "ativo";
}

function textoDesconto(c: Coupon) {
  if (c.discountPct !== null) return `${c.discountPct}%`;
  if (c.discountFlat !== null) return `− ${fmtBRL.format(Number(c.discountFlat))}`;
  return "—";
}

const emptyForm = {
  code: "",
  type: "pct" as "pct" | "flat",
  discountPct: "",
  discountFlat: "",
  maxUses: "",
  expiresAt: "",
  courseId: "",
  active: true,
};

const label = "block text-xs font-semibold text-muted uppercase tracking-wider mb-1.5";
const input =
  "w-full min-w-0 px-3 py-2.5 rounded-lg border border-border bg-white text-sm text-foreground placeholder:text-muted/40 focus:outline-none focus:border-primary/50";

export default function CouponManager({
  coupons,
  cursos,
  agora: agoraIso,
}: {
  coupons: Coupon[];
  cursos: { id: string; title: string }[];
  agora: string;
}) {
  const agora = new Date(agoraIso).getTime();
  const nomeCurso = (id: string | null) => (id ? cursos.find((x) => x.id === id)?.title ?? "Curso removido" : null);

  const [form, setForm] = useState<{ open: boolean; editing: Coupon | null }>({ open: false, editing: null });
  const [fields, setFields] = useState(emptyForm);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiado, setCopiado] = useState<string | null>(null);
  const [aba, setAba] = useState<"todos" | Situacao>("todos");
  const [busca, setBusca] = useState("");
  const [limite, setLimite] = useState(POR_PAGINA);

  const comSituacao = useMemo(() => coupons.map((c) => ({ c, s: situacao(c, agora) })), [coupons, agora]);

  const base = useMemo(() => {
    const q = busca.trim().toUpperCase();
    if (!q) return comSituacao;
    return comSituacao.filter(({ c }) =>
      c.code.includes(q) || (nomeCurso(c.courseId) ?? "").toUpperCase().includes(q),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comSituacao, busca]);

  const contagem = useMemo(() => {
    const n: Record<string, number> = { todos: base.length };
    for (const { s } of base) n[s] = (n[s] ?? 0) + 1;
    return n;
  }, [base]);

  const filtrados = aba === "todos" ? base : base.filter(({ s }) => s === aba);
  const visiveis = filtrados.slice(0, limite);

  function openCreate() {
    setFields(emptyForm);
    setError("");
    setForm({ open: true, editing: null });
  }

  function openEdit(c: Coupon) {
    setFields({
      code:         c.code,
      type:         c.discountPct !== null ? "pct" : "flat",
      discountPct:  c.discountPct?.toString() ?? "",
      discountFlat: c.discountFlat?.toString() ?? "",
      maxUses:      c.maxUses?.toString() ?? "",
      expiresAt:    c.expiresAt ? fmtISO.format(new Date(c.expiresAt)) : "",
      courseId:     c.courseId ?? "",
      active:       c.active,
    });
    setError("");
    setForm({ open: true, editing: c });
  }

  function close() {
    setForm({ open: false, editing: null });
    setError("");
  }

  function handleSubmit() {
    setError("");
    startTransition(async () => {
      try {
        const payload = {
          code:         fields.code,
          discountPct:  fields.type === "pct"  && fields.discountPct  ? Number(fields.discountPct)  : null,
          discountFlat: fields.type === "flat" && fields.discountFlat ? Number(fields.discountFlat) : null,
          maxUses:      fields.maxUses ? Number(fields.maxUses) : null,
          expiresAt:    fields.expiresAt || null,
          courseId:     fields.courseId || null,
        };
        if (form.editing) await updateCoupon(form.editing.id, { ...payload, active: fields.active });
        else await createCoupon(payload);
        close();
      } catch (e: unknown) {
        setError((e as Error).message ?? "Erro ao salvar");
      }
    });
  }

  // As ações revalidam /admin/cupons, e a lista chega atualizada pelas props.
  function handleToggle(c: Coupon) {
    setOcupado(c.id);
    startTransition(async () => {
      await toggleCoupon(c.id, !c.active);
      setOcupado(null);
    });
  }

  function handleDelete(c: Coupon) {
    const aviso = c.usesCount > 0
      ? `O cupom "${c.code}" já foi usado ${c.usesCount}× e o histórico de usos será apagado junto. Prefira desativar. Excluir mesmo assim?`
      : `Excluir o cupom "${c.code}"? Esta ação não pode ser desfeita.`;
    if (!confirm(aviso)) return;
    setOcupado(c.id);
    startTransition(async () => {
      await deleteCoupon(c.id);
      setOcupado(null);
    });
  }

  async function copiar(code: string) {
    await navigator.clipboard.writeText(code);
    setCopiado(code);
    setTimeout(() => setCopiado((x) => (x === code ? null : x)), 1500);
  }

  function codigo(c: Coupon) {
    return (
      <span className="inline-flex items-center gap-1.5 min-w-0">
        <span className="text-sm font-semibold tracking-wide text-foreground break-all">{c.code}</span>
        <button
          onClick={() => copiar(c.code)}
          title="Copiar código"
          aria-label={`Copiar ${c.code}`}
          className="shrink-0 p-1 rounded-md text-muted hover:text-primary hover:bg-primary/10 transition-colors"
        >
          {copiado === c.code ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
        </button>
      </span>
    );
  }

  function chip(s: Situacao) {
    return (
      <span className={`inline-block whitespace-nowrap text-[11px] font-semibold px-2 py-0.5 rounded-full border ${SITUACAO[s].color}`}>
        {SITUACAO[s].label}
      </span>
    );
  }

  function usos(c: Coupon) {
    const pct = c.maxUses ? Math.min(100, (c.usesCount / c.maxUses) * 100) : null;
    const aberto = expandedId === c.id;
    return (
      <div className="flex flex-col gap-1 min-w-[7rem]">
        {c.usesCount > 0 ? (
          <button
            onClick={() => setExpandedId(aberto ? null : c.id)}
            className="inline-flex items-center gap-1 text-sm text-primary hover:underline self-start"
            aria-expanded={aberto}
          >
            {c.usesCount}{c.maxUses !== null ? ` de ${c.maxUses}` : ""} {c.usesCount === 1 && c.maxUses === null ? "uso" : c.maxUses === null ? "usos" : ""}
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${aberto ? "rotate-180" : ""}`} />
          </button>
        ) : (
          <span className="text-sm text-muted">0{c.maxUses !== null ? ` de ${c.maxUses}` : " usos"}</span>
        )}
        {pct !== null && (
          <div className="h-1.5 w-full max-w-[8rem] bg-border/50 rounded-full overflow-hidden">
            <div className={`h-full rounded-full ${pct >= 100 ? "bg-amber-500" : "bg-primary"}`} style={{ width: `${pct}%` }} />
          </div>
        )}
      </div>
    );
  }

  function historico(c: Coupon) {
    if (expandedId !== c.id || !c.usages?.length) return null;
    return (
      <div className="rounded-xl bg-background/70 border border-border px-3 py-2.5">
        <p className="text-[11px] font-semibold text-muted uppercase tracking-wider mb-2">Histórico de usos</p>
        <ul className="flex flex-col gap-1.5">
          {c.usages.map((u, i) => (
            <li key={i} className="flex items-start justify-between gap-3 text-xs">
              <span className="text-foreground min-w-0 [overflow-wrap:anywhere]">{u.courseTitle}</span>
              <span className="text-muted whitespace-nowrap">{fmtDiaHora.format(new Date(u.usedAt))}</span>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  function acoes(c: Coupon, compacto?: boolean) {
    const busy = ocupado === c.id;
    const toggle = (
      <button
        onClick={() => handleToggle(c)}
        disabled={busy}
        title={c.active ? "Desativar" : "Ativar"}
        className={`inline-flex items-center gap-1.5 rounded-lg transition-colors disabled:opacity-50 ${
          compacto ? "p-1.5 hover:bg-border/50" : "text-xs font-semibold px-3 py-2 border border-border bg-white"
        }`}
      >
        {busy ? <Loader2 className="w-4 h-4 animate-spin text-muted" />
          : c.active ? <ToggleRight className="w-5 h-5 text-emerald-600" />
          : <ToggleLeft className="w-5 h-5 text-muted/60" />}
        {compacto ? <span className="sr-only">{c.active ? "Desativar" : "Ativar"}</span> : c.active ? "Desativar" : "Ativar"}
      </button>
    );
    const editar = (
      <button
        onClick={() => openEdit(c)}
        title="Editar"
        className={compacto
          ? "p-1.5 rounded-lg text-muted hover:text-foreground hover:bg-border/50 transition-colors"
          : "inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg border border-border bg-white text-foreground"}
      >
        <Pencil className={compacto ? "w-4 h-4" : "w-3.5 h-3.5"} />
        {compacto ? <span className="sr-only">Editar</span> : "Editar"}
      </button>
    );
    const excluir = (
      <button
        onClick={() => handleDelete(c)}
        disabled={busy}
        title="Excluir"
        className={compacto
          ? "p-1.5 rounded-lg text-muted hover:text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50"
          : "inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg border border-red-200 bg-white text-red-700 disabled:opacity-50"}
      >
        <Trash2 className={compacto ? "w-4 h-4" : "w-3.5 h-3.5"} />
        {compacto ? <span className="sr-only">Excluir</span> : "Excluir"}
      </button>
    );
    return (
      <div className={compacto ? "flex items-center justify-end gap-1" : "flex flex-wrap gap-2"}>
        {toggle}{editar}{excluir}
      </div>
    );
  }

  const abas: { id: "todos" | Situacao; label: string }[] = [
    { id: "todos", label: "Todos" },
    ...(Object.keys(SITUACAO) as Situacao[])
      .filter((s) => s === "ativo" || (contagem[s] ?? 0) > 0 || aba === s)
      .map((s) => ({ id: s, label: SITUACAO[s].aba })),
  ];

  return (
    <div className="flex flex-col gap-4">
      {/* Abas */}
      <div className="flex flex-wrap gap-1.5">
        {abas.map((a) => {
          const ativa = aba === a.id;
          return (
            <button
              key={a.id}
              onClick={() => { setAba(a.id); setLimite(POR_PAGINA); }}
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

      {/* Busca + novo */}
      <div className="flex flex-col-reverse sm:flex-row sm:items-center gap-2">
        <label className="relative flex-1 sm:max-w-sm">
          <span className="sr-only">Buscar</span>
          <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="search"
            value={busca}
            onChange={(e) => { setBusca(e.target.value); setLimite(POR_PAGINA); }}
            placeholder="Buscar código ou curso"
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-border text-sm text-foreground placeholder:text-muted/60 focus:outline-none focus:border-primary/50"
          />
        </label>
        <button
          onClick={openCreate}
          className="sm:ml-auto inline-flex items-center justify-center gap-2 text-sm font-semibold px-4 py-2.5 rounded-xl bg-primary text-white hover:bg-primary-dark transition-colors"
        >
          <Plus className="w-4 h-4" />
          Novo cupom
        </button>
      </div>

      <p className="text-xs text-muted">
        {filtrados.length} cupo{filtrados.length === 1 ? "m" : "ns"}
        {filtrados.length > visiveis.length && ` · mostrando ${visiveis.length}`}
      </p>

      {coupons.length === 0 ? (
        <div className="bg-white border border-border rounded-2xl px-5 py-16 text-center">
          <p className="text-sm text-muted">Nenhum cupom cadastrado ainda.</p>
          <button onClick={openCreate} className="mt-4 text-sm font-semibold text-primary hover:underline">
            Criar primeiro cupom →
          </button>
        </div>
      ) : filtrados.length === 0 ? (
        <div className="bg-white rounded-2xl border border-border text-center text-muted py-12 px-4 text-sm">
          Nenhum cupom encontrado.
        </div>
      ) : (
        <>
          {/* Celular e tablet */}
          <ul className="lg:hidden grid grid-cols-1 md:grid-cols-2 gap-3 items-start">
            {visiveis.map(({ c, s }) => (
              <li key={c.id} className="bg-white rounded-2xl border border-border p-4 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex flex-col gap-0.5">
                    {codigo(c)}
                    <span className="text-xs text-muted line-clamp-2 [overflow-wrap:anywhere]">
                      {nomeCurso(c.courseId) ? `Só ${nomeCurso(c.courseId)}` : "Todos os cursos"}
                    </span>
                  </div>
                  <div className="shrink-0 flex flex-col items-end gap-1">
                    <span className="text-lg font-bold text-primary tabular-nums whitespace-nowrap">{textoDesconto(c)}</span>
                    {chip(s)}
                  </div>
                </div>
                <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
                  {usos(c)}
                  <span className="text-xs text-muted">{c.expiresAt ? `até ${fmtDia.format(new Date(c.expiresAt))}` : "sem validade"}</span>
                </div>
                {historico(c)}
                {acoes(c)}
              </li>
            ))}
          </ul>

          {/* Computador */}
          <div className="hidden lg:block bg-white border border-border rounded-2xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-background/50">
                  {["Código", "Desconto", "Usos", "Validade", "Situação", ""].map((h, i) => (
                    <th key={i} className="text-left text-xs font-semibold text-muted px-4 py-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {visiveis.map(({ c, s }) => (
                  <tr key={c.id} className="align-top hover:bg-background/50 transition-colors">
                    <td className="px-4 py-3.5 max-w-[20rem]">
                      {codigo(c)}
                      <span className="block text-xs text-muted mt-0.5 line-clamp-2">
                        {nomeCurso(c.courseId) ? `Só ${nomeCurso(c.courseId)}` : "Todos os cursos"}
                      </span>
                      <div className="mt-2 empty:hidden">{historico(c)}</div>
                    </td>
                    <td className="px-4 py-3.5 text-base font-bold text-primary tabular-nums whitespace-nowrap">{textoDesconto(c)}</td>
                    <td className="px-4 py-3.5">{usos(c)}</td>
                    <td className="px-4 py-3.5 text-xs text-muted whitespace-nowrap">
                      {c.expiresAt ? fmtDia.format(new Date(c.expiresAt)) : "Sem validade"}
                    </td>
                    <td className="px-4 py-3.5">{chip(s)}</td>
                    <td className="px-4 py-3.5">{acoes(c, true)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filtrados.length > visiveis.length && (
            <button
              onClick={() => setLimite((l) => l + POR_PAGINA)}
              className="self-center text-sm font-semibold text-primary px-4 py-2 rounded-xl border border-border bg-white hover:bg-background"
            >
              Mostrar mais {Math.min(POR_PAGINA, filtrados.length - visiveis.length)}
            </button>
          )}
        </>
      )}

      {/* Modal criar/editar */}
      {form.open && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm sm:p-4">
          <div className="bg-white border border-border rounded-t-2xl sm:rounded-2xl p-5 sm:p-6 w-full max-w-md shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-semibold text-foreground">
                {form.editing ? "Editar cupom" : "Novo cupom"}
              </h2>
              <button onClick={close} aria-label="Fechar" className="p-1.5 rounded-lg text-muted hover:text-foreground hover:bg-border/50 transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className={label} htmlFor="cupom-codigo">Código do cupom *</label>
                <input
                  id="cupom-codigo"
                  value={fields.code}
                  onChange={(e) => setFields((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                  placeholder="Ex: DESCONTO20"
                  className={`${input} font-semibold tracking-wide`}
                />
              </div>

              <div>
                <span className={label}>Tipo de desconto *</span>
                <div className="grid grid-cols-2 gap-2">
                  {(["pct", "flat"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setFields((f) => ({ ...f, type: t }))}
                      className={`py-2.5 rounded-lg border text-sm font-semibold transition-all ${
                        fields.type === t ? "border-primary bg-primary/5 text-primary" : "border-border text-muted hover:border-primary/30"
                      }`}
                    >
                      {t === "pct" ? "Percentual (%)" : "Valor fixo (R$)"}
                    </button>
                  ))}
                </div>
              </div>

              {fields.type === "pct" ? (
                <div>
                  <label className={label} htmlFor="cupom-pct">Percentual de desconto *</label>
                  <div className="relative">
                    <input
                      id="cupom-pct"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={100}
                      value={fields.discountPct}
                      onChange={(e) => setFields((f) => ({ ...f, discountPct: e.target.value }))}
                      placeholder="Ex: 20"
                      className={`${input} pr-10`}
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted">%</span>
                  </div>
                </div>
              ) : (
                <div>
                  <label className={label} htmlFor="cupom-flat">Valor do desconto *</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted">R$</span>
                    <input
                      id="cupom-flat"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step={0.01}
                      value={fields.discountFlat}
                      onChange={(e) => setFields((f) => ({ ...f, discountFlat: e.target.value }))}
                      placeholder="Ex: 50.00"
                      className={`${input} pl-9`}
                    />
                  </div>
                </div>
              )}

              <div>
                <label className={label} htmlFor="cupom-curso">Vale para</label>
                <select
                  id="cupom-curso"
                  value={fields.courseId}
                  onChange={(e) => setFields((f) => ({ ...f, courseId: e.target.value }))}
                  className={input}
                >
                  <option value="">Todos os cursos</option>
                  {cursos.map((x) => (
                    <option key={x.id} value={x.id}>{x.title}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="min-w-0">
                  <label className={label} htmlFor="cupom-usos">Limite de usos</label>
                  <input
                    id="cupom-usos"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    value={fields.maxUses}
                    onChange={(e) => setFields((f) => ({ ...f, maxUses: e.target.value }))}
                    placeholder="Ilimitado"
                    className={input}
                  />
                </div>
                <div className="min-w-0">
                  <label className={label} htmlFor="cupom-validade">Vale até</label>
                  <input
                    id="cupom-validade"
                    type="date"
                    value={fields.expiresAt}
                    onChange={(e) => setFields((f) => ({ ...f, expiresAt: e.target.value }))}
                    className={input}
                  />
                </div>
              </div>
              <p className="text-xs text-muted -mt-2">A validade vai até 23h59 do dia escolhido (horário de Brasília).</p>

              {form.editing && (
                <div className="flex items-center justify-between py-2">
                  <span className="text-sm text-foreground">Cupom ativo</span>
                  <button
                    type="button"
                    onClick={() => setFields((f) => ({ ...f, active: !f.active }))}
                    className="flex items-center gap-2"
                  >
                    {fields.active ? <ToggleRight className="w-6 h-6 text-emerald-600" /> : <ToggleLeft className="w-6 h-6 text-muted/40" />}
                    <span className={`text-sm font-semibold ${fields.active ? "text-emerald-700" : "text-muted/60"}`}>
                      {fields.active ? "Ativo" : "Inativo"}
                    </span>
                  </button>
                </div>
              )}

              {error && <p className="text-xs text-red-600">{error}</p>}
            </div>

            <div className="flex gap-3 mt-6">
              <button
                type="button"
                onClick={close}
                className="flex-1 text-sm font-semibold px-4 py-2.5 rounded-xl border border-border text-muted hover:text-foreground hover:border-foreground/30 transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={isPending}
                className="flex-1 flex items-center justify-center gap-2 text-sm font-semibold px-4 py-2.5 rounded-xl bg-primary text-white hover:bg-primary-dark disabled:opacity-60 transition-colors"
              >
                {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                {form.editing ? "Salvar alterações" : "Criar cupom"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
