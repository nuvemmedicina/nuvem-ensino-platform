"use client";

import { useMemo, useState, useTransition } from "react";
import { Search, Send } from "lucide-react";
import type { AlunoFacop } from "@/lib/certificadosFacop";
import { pedirDadosCertificado, type ResultadoPedido } from "./actions";

type Situacao = "todos" | "sem-pedido" | "aguardando" | "recebidos";

const ABAS: { id: Situacao; label: string }[] = [
  { id: "todos", label: "Todos" },
  { id: "sem-pedido", label: "Sem pedido" },
  { id: "aguardando", label: "Aguardando resposta" },
  { id: "recebidos", label: "Dados recebidos" },
];

const campo =
  "w-full min-w-0 text-sm px-3 py-2 rounded-xl border border-border bg-white text-foreground focus:outline-none focus:border-primary/50";

const data = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) : "");

function semAcento(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

function situacaoDe(a: AlunoFacop): Exclude<Situacao, "todos"> {
  if (a.respondidoEm) return "recebidos";
  if (a.pedidoEm) return "aguardando";
  return "sem-pedido";
}

function Pedido({ a }: { a: AlunoFacop }) {
  if (a.respondidoEm)
    return <span className="inline-flex whitespace-nowrap px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-semibold">Recebido {data(a.respondidoEm)}</span>;
  if (a.pedidoEm)
    return <span className="inline-flex whitespace-nowrap px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-semibold">Pedido {data(a.pedidoEm)}</span>;
  return <span className="inline-flex whitespace-nowrap px-2.5 py-0.5 rounded-full bg-slate-50 text-slate-600 border border-slate-200 text-[11px] font-semibold">Sem pedido</span>;
}

function Barra({ valor, total, cheio }: { valor: number; total: number; cheio?: boolean }) {
  const pct = total ? Math.min(100, (100 * valor) / total) : 0;
  return (
    <div className="h-1.5 w-full bg-border/50 rounded-full overflow-hidden">
      <div className={`h-full rounded-full ${cheio ? "bg-emerald-500" : "bg-primary"}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function TabelaFacop({ alunos, totalAulas, totalProvas }: { alunos: AlunoFacop[]; totalAulas: number; totalProvas: number }) {
  const [minProvas, setMinProvas] = useState(totalProvas > 0 ? Math.max(totalProvas - 1, 1) : 0);
  const [situacao, setSituacao] = useState<Situacao>("todos");
  const [busca, setBusca] = useState("");
  const [selecionados, setSelecionados] = useState<Set<string>>(new Set());
  const [resultado, setResultado] = useState<ResultadoPedido | null>(null);
  const [erro, setErro] = useState("");
  const [enviando, iniciar] = useTransition();

  // Filtros que valem para todas as abas (provas e busca); a contagem das abas os respeita.
  const base = useMemo(() => {
    const q = semAcento(busca.trim());
    return alunos.filter((a) => {
      if (a.provasAprovadas < minProvas) return false;
      if (q && !semAcento(`${a.nome} ${a.email}`).includes(q)) return false;
      return true;
    });
  }, [alunos, minProvas, busca]);

  const contagem = useMemo(() => {
    const c: Record<Situacao, number> = { todos: base.length, "sem-pedido": 0, aguardando: 0, recebidos: 0 };
    for (const a of base) c[situacaoDe(a)]++;
    return c;
  }, [base]);

  const visiveis = situacao === "todos" ? base : base.filter((a) => situacaoDe(a) === situacao);

  const todosMarcados = visiveis.length > 0 && visiveis.every((a) => selecionados.has(a.enrollmentId));
  const alternar = (id: string) =>
    setSelecionados((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const alternarTodos = () =>
    setSelecionados((s) => {
      const n = new Set(s);
      if (todosMarcados) visiveis.forEach((a) => n.delete(a.enrollmentId));
      else visiveis.forEach((a) => n.add(a.enrollmentId));
      return n;
    });

  function enviar() {
    const ids = [...selecionados];
    const jaPedidos = alunos.filter((a) => selecionados.has(a.enrollmentId) && a.pedidoEm).length;
    const aviso = jaPedidos ? `\n\n${jaPedidos} já tinham recebido o pedido e vão receber o e-mail de novo.` : "";
    if (!window.confirm(`Enviar o pedido de dados do certificado por e-mail para ${ids.length} aluno(s)?${aviso}`)) return;
    setErro("");
    setResultado(null);
    iniciar(async () => {
      try {
        setResultado(await pedirDadosCertificado(ids));
        setSelecionados(new Set());
      } catch (e) {
        setErro(e instanceof Error ? e.message : "Não foi possível enviar.");
      }
    });
  }

  const botaoEnviar = (extra: string) => (
    <button
      type="button"
      onClick={enviar}
      disabled={selecionados.size === 0 || enviando}
      className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-full bg-primary text-white text-sm font-semibold hover:bg-primary/90 disabled:opacity-50 ${extra}`}
    >
      <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
      {enviando ? "Enviando…" : `Pedir dados a ${selecionados.size} ${selecionados.size === 1 ? "aluno" : "alunos"}`}
    </button>
  );

  return (
    <div className="flex flex-col gap-4 pb-20 md:pb-0">
      {/* Situação */}
      <div className="flex flex-wrap gap-1.5">
        {ABAS.map((a) => {
          const ativa = situacao === a.id;
          return (
            <button
              key={a.id}
              onClick={() => setSituacao(a.id)}
              className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg transition-colors ${
                ativa ? "bg-primary text-white" : "text-muted hover:text-foreground bg-white border border-border"
              }`}
            >
              {a.label}
              <span className={`tabular-nums ${ativa ? "text-white/80" : "text-muted/70"}`}>{contagem[a.id]}</span>
            </button>
          );
        })}
      </div>

      {/* Busca, provas e envio */}
      <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[minmax(0,20rem)_auto_1fr] items-center gap-2">
        <label className="relative">
          <span className="sr-only">Buscar aluno</span>
          <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar aluno ou e-mail"
            className={`${campo} pl-9 placeholder:text-muted/60`}
          />
        </label>
        <label className="flex items-center gap-2 text-sm text-muted">
          <span className="whitespace-nowrap">Provas aprovadas</span>
          <select value={minProvas} onChange={(e) => setMinProvas(Number(e.target.value))} className={campo}>
            {Array.from({ length: totalProvas + 1 }, (_, n) => (
              <option key={n} value={n}>
                {n === 0 ? "qualquer número" : n === totalProvas ? `todas (${n})` : `${n} ou mais`}
              </option>
            ))}
          </select>
        </label>
        <div className="hidden md:flex justify-end">{botaoEnviar("")}</div>
      </div>

      <div aria-live="polite" className="text-sm empty:hidden">
        {resultado && (
          <p className={`rounded-xl px-4 py-3 ${resultado.falhas.length ? "bg-amber-50 text-amber-900" : "bg-emerald-50 text-emerald-900"}`}>
            {resultado.enviados} e-mail(s) enviado(s).
            {resultado.falhas.length > 0 && ` Não chegaram: ${resultado.falhas.join(", ")} (veja em E-mails).`}
          </p>
        )}
        {erro && <p className="rounded-xl px-4 py-3 bg-red-50 text-red-800">{erro}</p>}
      </div>

      {visiveis.length === 0 ? (
        <div className="bg-white rounded-2xl border border-border text-center text-muted py-12 px-4 text-sm">
          Nenhum aluno com esses filtros.
        </div>
      ) : (
        <>
          {/* Celular e tablet */}
          <div className="md:hidden flex flex-col gap-3">
            <label className="flex items-center gap-2.5 text-sm text-foreground px-1">
              <input type="checkbox" checked={todosMarcados} onChange={alternarTodos} className="w-5 h-5 accent-[#00475E]" />
              Selecionar os {visiveis.length} da lista
            </label>
            <ul className="flex flex-col gap-3">
              {visiveis.map((a) => {
                const marcado = selecionados.has(a.enrollmentId);
                const todasProvas = a.provasAprovadas === totalProvas && totalProvas > 0;
                return (
                  <li key={a.enrollmentId}>
                    <label className={`flex gap-3 rounded-2xl border p-4 cursor-pointer ${marcado ? "bg-primary/5 border-primary/40" : "bg-white border-border"}`}>
                      <input
                        type="checkbox"
                        checked={marcado}
                        onChange={() => alternar(a.enrollmentId)}
                        aria-label={`Selecionar ${a.nome}`}
                        className="w-5 h-5 mt-0.5 shrink-0 accent-[#00475E]"
                      />
                      <div className="flex-1 min-w-0 flex flex-col gap-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-foreground leading-tight">{a.nome}</p>
                            <p className="text-xs text-muted break-all">{a.email}</p>
                          </div>
                          <Pedido a={a} />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="flex flex-col gap-1">
                            <span className="text-xs text-muted">Aulas <span className="text-foreground font-semibold tabular-nums">{a.aulas}/{totalAulas}</span></span>
                            <Barra valor={a.aulas} total={totalAulas} />
                          </div>
                          <div className="flex flex-col gap-1">
                            <span className="text-xs text-muted">Provas <span className={`font-semibold tabular-nums ${todasProvas ? "text-emerald-700" : "text-foreground"}`}>{a.provasAprovadas}/{totalProvas}</span></span>
                            <Barra valor={a.provasAprovadas} total={totalProvas} cheio={todasProvas} />
                          </div>
                        </div>
                        <p className="text-xs text-muted">
                          Última aula: {data(a.ultimaAtividade) || "nunca"}
                          {a.faltando.length > 0 && <> · <span className="text-amber-700">falta {a.faltando.join(", ")}</span></>}
                        </p>
                      </div>
                    </label>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Computador */}
          <div className="hidden md:block bg-white border border-border rounded-2xl overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-background/50">
                  <th className="px-4 py-3 w-10">
                    <input type="checkbox" checked={todosMarcados} onChange={alternarTodos} aria-label="Selecionar todos os alunos visíveis" className="w-4 h-4 accent-[#00475E]" />
                  </th>
                  {["Aluno", "Aulas", "Provas", "Última aula", "Pedido de dados"].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-muted">{h}</th>
                  ))}
                  <th className="px-4 py-3 text-left text-xs font-semibold text-muted hidden lg:table-cell">Falta no cadastro</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {visiveis.map((a) => {
                  const marcado = selecionados.has(a.enrollmentId);
                  const todasProvas = a.provasAprovadas === totalProvas && totalProvas > 0;
                  return (
                    <tr key={a.enrollmentId} className={marcado ? "bg-primary/5" : "hover:bg-background/60"}>
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={marcado}
                          onChange={() => alternar(a.enrollmentId)}
                          aria-label={`Selecionar ${a.nome}`}
                          className="w-4 h-4 accent-[#00475E]"
                        />
                      </td>
                      <td className="px-4 py-3 max-w-[18rem]">
                        <p className="font-semibold text-foreground">{a.nome}</p>
                        <p className="text-xs text-muted break-all">{a.email}</p>
                      </td>
                      <td className="px-4 py-3 w-32">
                        <div className="flex flex-col gap-1">
                          <span className="tabular-nums whitespace-nowrap">
                            {a.aulas}/{totalAulas}
                            <span className="text-muted text-xs"> · {totalAulas ? Math.round((100 * a.aulas) / totalAulas) : 0}%</span>
                          </span>
                          <Barra valor={a.aulas} total={totalAulas} />
                        </div>
                      </td>
                      <td className="px-4 py-3 w-24">
                        <div className="flex flex-col gap-1">
                          <span className={`tabular-nums ${todasProvas ? "font-semibold text-emerald-700" : ""}`}>
                            {a.provasAprovadas}/{totalProvas}
                          </span>
                          <Barra valor={a.provasAprovadas} total={totalProvas} cheio={todasProvas} />
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted whitespace-nowrap">{data(a.ultimaAtividade) || "nunca"}</td>
                      <td className="px-4 py-3"><Pedido a={a} /></td>
                      <td className="px-4 py-3 text-xs hidden lg:table-cell">
                        {a.faltando.length ? <span className="text-amber-700">{a.faltando.join(", ")}</span> : <span className="text-muted">Nada</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Barra fixa de envio no celular */}
      {selecionados.size > 0 && (
        <div className="md:hidden fixed inset-x-0 bottom-0 z-40 bg-white/95 backdrop-blur border-t border-border px-4 py-3">
          {botaoEnviar("w-full")}
        </div>
      )}
    </div>
  );
}
