"use client";

import Link from "next/link";
import { useState } from "react";
import { Loader2, X, CheckCircle, Award, Ticket, Trophy, Phone } from "lucide-react";
import { cancelEnrollment, confirmPayment, emitirCertificado } from "./actions";

export type Matricula = {
  id: string;
  courseId: string;
  status: string;
  enrolledAt: string;
  temCertificado: boolean;
  user: { name: string | null; email: string; phone: string | null };
  course: { title: string; slug: string; totalSeats: number | null };
  _count: { attendances: number };
  payment: {
    status: string;
    method: string;
    amount: number;
    couponCode: string | null;
    pontosUsados: number | null;
  } | null;
};

export const STATUS: Record<string, { label: string; color: string }> = {
  PENDING:   { label: "Aguard. pagamento", color: "bg-amber-50 text-amber-800 border-amber-200" },
  ACTIVE:    { label: "Ativa",             color: "bg-emerald-50 text-emerald-800 border-emerald-200" },
  COMPLETED: { label: "Concluída",         color: "bg-sky-50 text-sky-800 border-sky-200" },
  CANCELLED: { label: "Cancelada",         color: "bg-slate-100 text-slate-600 border-slate-200" },
  REFUNDED:  { label: "Reembolsada",       color: "bg-orange-50 text-orange-800 border-orange-200" },
  SUSPENDED: { label: "Suspensa",          color: "bg-red-50 text-red-700 border-red-200" },
};

const fmtBRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function ehGratuita(e: Matricula) {
  return e.payment === null || e.payment.method === "FREE";
}

function StatusChip({ status }: { status: string }) {
  const s = STATUS[status] ?? { label: status, color: "bg-slate-100 text-slate-600 border-slate-200" };
  return (
    <span className={`inline-block whitespace-nowrap text-[11px] font-semibold px-2 py-0.5 rounded-full border ${s.color}`}>
      {s.label}
    </span>
  );
}

function Pagamento({ e }: { e: Matricula }) {
  const p = e.payment;
  const desconto = p?.couponCode ? (
    <span className="inline-flex items-center gap-1 whitespace-nowrap text-[11px] font-semibold px-2 py-0.5 rounded-full bg-sky-50 text-sky-800 border border-sky-200">
      <Ticket className="w-3 h-3" aria-hidden="true" />
      {p.couponCode}
    </span>
  ) : p?.pontosUsados ? (
    <span className="inline-flex items-center gap-1 whitespace-nowrap text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
      <Trophy className="w-3 h-3" aria-hidden="true" />
      {p.pontosUsados} pontos
    </span>
  ) : null;

  if (ehGratuita(e)) {
    return (
      <span className="inline-flex flex-wrap items-center gap-1.5">
        <span className="text-xs font-semibold text-sky-700">Gratuita</span>
        {desconto}
      </span>
    );
  }
  const pago = p!.status === "PAID";
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <span className="text-sm font-semibold text-foreground tabular-nums whitespace-nowrap">{fmtBRL.format(p!.amount)}</span>
      <span className={`text-xs font-semibold ${pago ? "text-emerald-700" : "text-amber-700"}`}>
        {pago ? "Pago" : p!.status === "FAILED" ? "Falhou" : p!.status === "REFUNDED" ? "Estornado" : "Aguardando"}
      </span>
      {desconto}
    </span>
  );
}

function Curso({ e, className }: { e: Matricula; className: string }) {
  return e.course.totalSeats !== null ? (
    <Link href={`/admin/cursos/${e.course.slug}/inscritos`} className={`${className} hover:text-primary transition-colors`}>
      {e.course.title}
    </Link>
  ) : (
    <span className={className}>{e.course.title}</span>
  );
}

function Presencas({ e }: { e: Matricula }) {
  if (e.course.totalSeats === null) return null;
  const n = e._count.attendances;
  return <>{n} {n === 1 ? "presença" : "presenças"}</>;
}

/** Botões de ação. `compacto` = só ícones (tabela); senão, botões com texto (cartão do celular). */
function Acoes({ e, compacto }: { e: Matricula; compacto?: boolean }) {
  const [ocupado, setOcupado] = useState<"" | "confirmar" | "emitir" | "cancelar">("");
  const [error, setError] = useState("");
  const nome = e.user.name ?? e.user.email;

  async function rodar(qual: "confirmar" | "emitir" | "cancelar", pergunta: string, fn: () => Promise<unknown>) {
    if (!confirm(pergunta)) return;
    setOcupado(qual);
    setError("");
    try {
      await fn();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setOcupado("");
    }
  }

  const botoes = [
    e.payment && e.payment.status !== "PAID" && {
      id: "confirmar" as const,
      label: "Confirmar pagamento",
      Icon: CheckCircle,
      cor: "hover:text-emerald-700 hover:bg-emerald-50",
      corTexto: "text-emerald-800 bg-emerald-50 border-emerald-200",
      run: () => rodar("confirmar", `Confirmar pagamento manualmente para ${nome}?`, () => confirmPayment(e.id)),
    },
    (e.status === "ACTIVE" || e.status === "COMPLETED") && !e.temCertificado && {
      id: "emitir" as const,
      label: "Emitir certificado",
      Icon: Award,
      cor: "hover:text-amber-700 hover:bg-amber-50",
      corTexto: "text-amber-800 bg-amber-50 border-amber-200",
      run: () => rodar("emitir", `Emitir o certificado de ${nome} em "${e.course.title}"? A matrícula fica como concluída e o aluno já pode baixar o certificado.`, () => emitirCertificado(e.id)),
    },
    e.status !== "CANCELLED" && e.status !== "REFUNDED" && {
      id: "cancelar" as const,
      label: "Cancelar",
      Icon: X,
      cor: "hover:text-red-600 hover:bg-red-50",
      corTexto: "text-red-700 bg-white border-red-200",
      run: () => rodar("cancelar", `Cancelar matrícula de ${nome} em "${e.course.title}"?`, () => cancelEnrollment(e.id)),
    },
  ].filter((b) => !!b);

  if (botoes.length === 0 && !error) return null;

  return (
    <div className={compacto ? "flex flex-col items-end gap-1" : "flex flex-col gap-1.5"}>
      <div className={compacto ? "flex items-center gap-1" : "flex flex-wrap gap-2"}>
        {botoes.map(({ id, label, Icon, cor, corTexto, run }) => {
          const icone = ocupado === id
            ? <Loader2 className={compacto ? "w-4 h-4 animate-spin" : "w-3.5 h-3.5 animate-spin"} />
            : <Icon className={compacto ? "w-4 h-4" : "w-3.5 h-3.5"} aria-hidden="true" />;
          return compacto ? (
            <button
              key={id}
              onClick={run}
              disabled={!!ocupado}
              title={label}
              aria-label={label}
              className={`p-1.5 rounded-lg text-muted transition-colors disabled:opacity-50 ${cor}`}
            >
              {icone}
            </button>
          ) : (
            <button
              key={id}
              onClick={run}
              disabled={!!ocupado}
              className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg border transition-opacity disabled:opacity-50 ${corTexto}`}
            >
              {icone}
              {label}
            </button>
          );
        })}
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

function Telefone({ phone }: { phone: string | null }) {
  if (!phone) return null;
  return (
    <a href={`tel:+55${phone.replace(/\D/g, "")}`} className="inline-flex items-center gap-1 text-xs text-muted hover:text-primary transition-colors">
      <Phone className="w-3 h-3" aria-hidden="true" />
      {phone}
    </a>
  );
}

/** Cartão para o celular. */
export function EnrollmentCard({ enrollment: e, fmtData }: { enrollment: Matricula; fmtData: (iso: string) => string }) {
  return (
    <li className="bg-white rounded-2xl border border-border p-4 flex flex-col gap-2.5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground leading-tight">{e.user.name || "—"}</p>
          <p className="text-xs text-muted break-all">{e.user.email}</p>
          <Telefone phone={e.user.phone} />
        </div>
        <div className="shrink-0 flex flex-col items-end gap-1">
          <StatusChip status={e.status} />
          {e.temCertificado && (
            <span className="inline-flex items-center gap-1 text-[11px] text-amber-700">
              <Award className="w-3 h-3" aria-hidden="true" /> Certificado
            </span>
          )}
        </div>
      </div>
      <Curso e={e} className="text-sm text-foreground line-clamp-2 [overflow-wrap:anywhere]" />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
        <span>{fmtData(e.enrolledAt)}</span>
        {e.course.totalSeats !== null && <span><Presencas e={e} /></span>}
      </div>
      <Pagamento e={e} />
      <Acoes e={e} />
    </li>
  );
}

/** Linha da tabela (computador). */
export function EnrollmentRow({ enrollment: e, fmtData }: { enrollment: Matricula; fmtData: (iso: string) => string }) {
  return (
    <tr className="hover:bg-background/50 transition-colors align-top">
      <td className="px-4 py-3.5 max-w-[16rem]">
        <p className="text-sm font-medium text-foreground">{e.user.name || "—"}</p>
        <p className="text-xs text-muted break-all">{e.user.email}</p>
        <Telefone phone={e.user.phone} />
      </td>
      <td className="px-4 py-3.5 max-w-[18rem]">
        <Curso e={e} className="text-sm text-foreground line-clamp-2" />
        {e.course.totalSeats !== null && (
          <p className="text-xs text-muted mt-0.5"><Presencas e={e} /></p>
        )}
      </td>
      <td className="px-4 py-3.5 text-xs text-muted whitespace-nowrap">{fmtData(e.enrolledAt)}</td>
      <td className="px-4 py-3.5"><Pagamento e={e} /></td>
      <td className="px-4 py-3.5">
        <div className="flex flex-col items-start gap-1">
          <StatusChip status={e.status} />
          {e.temCertificado && (
            <span className="inline-flex items-center gap-1 text-[11px] text-amber-700">
              <Award className="w-3 h-3" aria-hidden="true" /> Certificado
            </span>
          )}
        </div>
      </td>
      <td className="px-4 py-3.5"><Acoes e={e} compacto /></td>
    </tr>
  );
}
