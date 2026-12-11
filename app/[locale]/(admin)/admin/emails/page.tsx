import { Suspense } from "react";
import { AlertTriangle, Mail } from "lucide-react";
import { CabecalhoAdmin } from "@/components/admin/CabecalhoAdmin";
import { prisma } from "@/lib/prisma";
import { EmailFilters } from "./EmailFilters";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string; status?: string; tipo?: string }>;
};

const LIMITE = 200;

function seteDiasAtras() {
  return new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
}

function Status({ ok }: { ok: boolean }) {
  return (
    <span
      className={`inline-block whitespace-nowrap text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
        ok ? "bg-emerald-50 text-emerald-800 border-emerald-200" : "bg-red-50 text-red-700 border-red-200"
      }`}
    >
      {ok ? "Entregue" : "Falhou"}
    </span>
  );
}

export default async function AdminEmailsPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const dateLocale = locale === "en" ? "en-US" : locale === "es" ? "es-ES" : "pt-BR";
  const fmt = new Intl.DateTimeFormat(dateLocale, {
    timeZone: "America/Sao_Paulo",
    day: "2-digit", month: "2-digit", year: "2-digit",
    hour: "2-digit", minute: "2-digit",
  });

  const { q = "", status = "ALL", tipo = "" } = await searchParams;
  const busca = q.trim();

  // Busca e tipo valem para todas as abas; a contagem das abas os respeita.
  const base = {
    ...(busca && { recipient: { contains: busca, mode: "insensitive" as const } }),
    ...(tipo && { kind: tipo }),
  };
  const where = {
    ...base,
    ...(status === "SENT" || status === "FAILED" ? { status: status as "SENT" | "FAILED" } : {}),
  };

  const seteDias = seteDiasAtras();

  const [logs, porStatus, geral, semana, tipos, ultimaFalha] = await Promise.all([
    prisma.emailLog.findMany({ where, orderBy: { createdAt: "desc" }, take: LIMITE }),
    prisma.emailLog.groupBy({ by: ["status"], where: base, _count: { _all: true } }),
    prisma.emailLog.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.emailLog.groupBy({ by: ["status"], where: { createdAt: { gte: seteDias } }, _count: { _all: true } }),
    prisma.emailLog.groupBy({ by: ["kind"], _count: { _all: true }, orderBy: { kind: "asc" } }),
    prisma.emailLog.findFirst({
      where: { status: "FAILED" },
      orderBy: { createdAt: "desc" },
      select: { createdAt: true, error: true, recipient: true, kind: true },
    }),
  ]);

  const conta = (g: typeof geral, s: "SENT" | "FAILED") => g.find((x) => x.status === s)?._count._all ?? 0;
  const enviados = conta(geral, "SENT");
  const falhas = conta(geral, "FAILED");
  const total = enviados + falhas;
  const semanaEnviados = conta(semana, "SENT");
  const semanaFalhas = conta(semana, "FAILED");
  const semanaTotal = semanaEnviados + semanaFalhas;

  const contagens = {
    ALL: conta(porStatus, "SENT") + conta(porStatus, "FAILED"),
    SENT: conta(porStatus, "SENT"),
    FAILED: conta(porStatus, "FAILED"),
  };
  const filtrado = contagens[status === "SENT" || status === "FAILED" ? status : "ALL"];

  const pct = (n: number, d: number) => (d ? `${(Math.round((n / d) * 1000) / 10).toString().replace(".", ",")}%` : "—");

  return (
    <div className="flex flex-col gap-5">
      <CabecalhoAdmin
        titulo="E-mails"
        subtitulo={total === 0 ? "Nenhum envio registrado ainda." : `${total} envio${total !== 1 ? "s" : ""} registrado${total !== 1 ? "s" : ""}`}
        icone={Mail}
        destaques={
          total > 0
            ? [
                { rotulo: "entregues", valor: enviados, tom: "ok" as const },
                { rotulo: "falharam", valor: falhas, tom: falhas > 0 ? ("alerta" as const) : undefined },
              ]
            : []
        }
      />

      {total > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: "Últimos 7 dias", value: String(semanaTotal), sub: `${semanaFalhas} falha${semanaFalhas !== 1 ? "s" : ""}`, alerta: semanaFalhas > 0 },
            { label: "Falha nos 7 dias", value: pct(semanaFalhas, semanaTotal), sub: "dos envios da semana", alerta: semanaTotal > 0 && semanaFalhas / semanaTotal > 0.05 },
            { label: "Entregues no total", value: String(enviados), sub: "aceitos pela Resend" },
            { label: "Falha no total", value: pct(falhas, total), sub: `${falhas} de ${total}`, alerta: falhas / total > 0.05 },
          ].map(({ label, value, sub, alerta }) => (
            <div key={label} className="bg-white border border-border rounded-2xl px-4 sm:px-5 py-4">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-muted">{label}</p>
              <p className={`text-xl sm:text-2xl font-bold tabular-nums mt-0.5 ${alerta ? "text-red-600" : "text-foreground"}`}>{value}</p>
              <p className="text-xs text-muted">{sub}</p>
            </div>
          ))}
        </div>
      )}

      {ultimaFalha && (
        <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-amber-900">
              Última falha em {fmt.format(ultimaFalha.createdAt)} · {ultimaFalha.kind}
            </p>
            <p className="text-xs text-amber-900 break-all">{ultimaFalha.recipient}</p>
            {ultimaFalha.error && <p className="text-xs text-amber-800 mt-0.5 [overflow-wrap:anywhere]">{ultimaFalha.error}</p>}
          </div>
        </div>
      )}

      <Suspense fallback={null}>
        <EmailFilters contagens={contagens} tipos={tipos.map((t) => ({ kind: t.kind, n: t._count._all }))} />
      </Suspense>

      {logs.length > 0 && (
        <p className="text-xs text-muted">
          {filtrado > logs.length ? `Mostrando os ${logs.length} mais recentes de ${filtrado}` : `${logs.length} envio${logs.length !== 1 ? "s" : ""}`}
        </p>
      )}

      {logs.length === 0 ? (
        <div className="bg-white rounded-2xl border border-border text-center text-muted py-12 px-4 text-sm">
          {total === 0
            ? "Nenhum envio encontrado. O registro começa a partir da primeira mensagem enviada depois que esta tela entrou no ar."
            : "Nenhum envio com esses filtros."}
        </div>
      ) : (
        <>
          {/* Celular */}
          <ul className="md:hidden flex flex-col gap-2.5">
            {logs.map((l) => (
              <li
                key={l.id}
                className={`rounded-2xl border p-4 flex flex-col gap-1.5 ${l.status === "SENT" ? "bg-white border-border" : "bg-red-50/40 border-red-200"}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-medium text-foreground break-all min-w-0">{l.recipient}</p>
                  <Status ok={l.status === "SENT"} />
                </div>
                <p className="text-xs text-muted">
                  {l.kind} · {fmt.format(l.createdAt)}
                </p>
                {l.error && <p className="text-xs text-red-700 [overflow-wrap:anywhere]">{l.error}</p>}
              </li>
            ))}
          </ul>

          {/* Computador */}
          <div className="hidden md:block bg-white border border-border rounded-2xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-background/50">
                  {["Quando", "Destinatário", "Tipo", "Situação", "Detalhe"].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-muted">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {logs.map((l) => (
                  <tr key={l.id} className={`align-top ${l.status === "SENT" ? "hover:bg-background/50" : "bg-red-50/40"}`}>
                    <td className="px-4 py-3 whitespace-nowrap text-xs text-muted">{fmt.format(l.createdAt)}</td>
                    <td className="px-4 py-3 text-sm text-foreground [overflow-wrap:anywhere] min-w-[14rem] max-w-[20rem]">{l.recipient}</td>
                    <td className="px-4 py-3 text-xs text-muted max-w-[12rem]">{l.kind}</td>
                    <td className="px-4 py-3"><Status ok={l.status === "SENT"} /></td>
                    <td className="px-4 py-3 text-xs max-w-md">
                      {l.error ? (
                        <span className="text-red-700 [overflow-wrap:anywhere]">{l.error}</span>
                      ) : (
                        <span className="text-muted/70 break-all" title="Id da mensagem na Resend">{l.providerId ?? "—"}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
