"use client";

import { useState, useTransition } from "react";
import { Pencil, X, Check, AlertCircle, KeyRound, Copy, Loader2, Phone, BadgeCheck, MailWarning } from "lucide-react";
import { updateUser, resendAccessLink } from "./actions";
import { RoleSelector } from "./RoleSelector";

type Role = "STUDENT" | "INSTRUCTOR" | "EDITOR" | "ADMIN";

export type Usuario = {
  id: string;
  name: string | null;
  email: string;
  phone: string | null;
  role: Role;
  emailVerified: boolean;   // boolean para não serializar Date
  hasAccess: boolean;       // tem senha definida ou login social
  google: boolean;
  _count: { enrollments: number };
  isSelf: boolean;
  cadastro: string;
};

const inputClass =
  "w-full min-w-0 px-3 py-2 rounded-lg border border-border bg-white text-sm text-foreground placeholder:text-muted/50 focus:outline-none focus:border-primary/50";

/** Estado e ações de um usuário, compartilhados pelo cartão (celular) e pela linha (computador). */
function useUsuario(u: Usuario) {
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [access, setAccess] = useState<{ link: string; emailSent: boolean; emailError: string | null } | null>(null);
  const [accessError, setAccessError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [isSending, startSending] = useTransition();

  function resend() {
    setAccessError(null);
    setCopied(false);
    startSending(async () => {
      try {
        setAccess(await resendAccessLink(u.id));
      } catch (err) {
        setAccessError((err as Error).message);
      }
    });
  }

  async function copyLink() {
    if (!access) return;
    await navigator.clipboard.writeText(access.link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function submit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      try {
        const r = await updateUser(u.id, formData);
        if (r.ok) setEditing(false);
        else setError(r.erro);
      } catch (err) {
        // Só cai aqui em falha real (rede, exceção inesperada) — os erros de
        // validação vêm no retorno, com a mensagem preservada.
        setError((err as Error).message);
      }
    });
  }

  return {
    editing, setEditing, error, setError, isPending, submit,
    access, accessError, copied, copyLink, isSending, resend,
  };
}
type Estado = ReturnType<typeof useUsuario>;

function FormEdicao({ u, s }: { u: Usuario; s: Estado }) {
  return (
    <form action={s.submit} className="flex flex-col gap-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="flex flex-col gap-1 min-w-0">
          <span className="text-[11px] font-semibold text-muted uppercase tracking-wider">Nome</span>
          <input name="name" defaultValue={u.name ?? ""} placeholder="Nome completo" className={inputClass} />
        </label>
        <label className="flex flex-col gap-1 min-w-0">
          <span className="text-[11px] font-semibold text-muted uppercase tracking-wider">E-mail</span>
          <input name="email" type="email" required defaultValue={u.email} placeholder="email@exemplo.com" className={inputClass} />
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="submit"
          disabled={s.isPending}
          className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg bg-primary text-white hover:bg-primary-dark disabled:opacity-50 transition-colors"
        >
          <Check className="w-3.5 h-3.5" />
          {s.isPending ? "Salvando…" : "Salvar"}
        </button>
        <button
          type="button"
          onClick={() => { s.setEditing(false); s.setError(null); }}
          className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg border border-border bg-white text-muted hover:text-foreground transition-colors"
        >
          <X className="w-3.5 h-3.5" />
          Cancelar
        </button>
      </div>
      {s.error && (
        <p className="flex items-center gap-2 text-red-600 text-xs">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          {s.error}
        </p>
      )}
    </form>
  );
}

/** Resultado do reenvio: o link aparece mesmo se o e-mail falhar. */
function ResultadoAcesso({ s }: { s: Estado }) {
  if (!s.access && !s.accessError) return null;
  return (
    <div className="flex flex-col gap-1.5">
      {s.access && (
        <div className="rounded-xl border border-border bg-background/60 px-3 py-2 max-w-md">
          <p className={`text-[11px] font-semibold ${s.access.emailSent ? "text-emerald-700" : "text-amber-700"}`}>
            {s.access.emailSent
              ? "E-mail enviado. Link válido por 7 dias:"
              : `E-mail não saiu (${s.access.emailError}). Envie o link por WhatsApp:`}
          </p>
          <div className="flex items-center gap-2 mt-1.5">
            <span className="flex-1 min-w-0 truncate text-[11px] text-foreground/80">{s.access.link}</span>
            <button
              onClick={s.copyLink}
              className="shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-1 rounded-md bg-primary text-white hover:bg-primary-dark transition-colors"
            >
              <Copy className="w-3 h-3" />
              {s.copied ? "Copiado!" : "Copiar"}
            </button>
          </div>
        </div>
      )}
      {s.accessError && <p className="text-[11px] text-red-600">{s.accessError}</p>}
    </div>
  );
}

function Selos({ u }: { u: Usuario }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      {!u.hasAccess && (
        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
          sem senha definida
        </span>
      )}
      {u.google && (
        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-50 text-slate-600 border border-slate-200">
          entra com Google
        </span>
      )}
    </span>
  );
}

function EmailVerificado({ ok, comTexto }: { ok: boolean; comTexto?: boolean }) {
  return ok ? (
    <span className="inline-flex items-center gap-1 text-xs text-emerald-700" title="E-mail verificado">
      <BadgeCheck className="w-4 h-4" aria-hidden="true" />
      {comTexto ? "E-mail verificado" : <span className="sr-only">E-mail verificado</span>}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-xs text-muted" title="E-mail não verificado">
      <MailWarning className="w-4 h-4" aria-hidden="true" />
      {comTexto ? "E-mail não verificado" : <span className="sr-only">E-mail não verificado</span>}
    </span>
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

/** Botões Editar / Link de acesso. `compacto` = só ícones. */
function Botoes({ u, s, compacto }: { u: Usuario; s: Estado; compacto?: boolean }) {
  const linkLabel = u.hasAccess ? "Enviar link de acesso" : "Enviar link para criar senha";
  if (compacto) {
    return (
      <div className="flex items-center justify-end gap-1">
        <button
          onClick={() => s.setEditing(true)}
          title="Editar nome / e-mail"
          aria-label="Editar nome / e-mail"
          className="p-1.5 rounded-lg text-muted hover:text-primary hover:bg-primary/10 transition-colors"
        >
          <Pencil className="w-4 h-4" />
        </button>
        <button
          onClick={s.resend}
          disabled={s.isSending}
          title={linkLabel}
          aria-label={linkLabel}
          className={`p-1.5 rounded-lg transition-colors hover:bg-primary/10 disabled:opacity-50 ${u.hasAccess ? "text-muted hover:text-primary" : "text-amber-600"}`}
        >
          {s.isSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
        </button>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap gap-2">
      <button
        onClick={() => s.setEditing(true)}
        className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg border border-border bg-white text-foreground"
      >
        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
        Editar
      </button>
      <button
        onClick={s.resend}
        disabled={s.isSending}
        className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg border disabled:opacity-50 ${
          u.hasAccess ? "border-border bg-white text-foreground" : "border-amber-200 bg-amber-50 text-amber-800"
        }`}
      >
        {s.isSending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />}
        {linkLabel}
      </button>
    </div>
  );
}

function Cartao({ u }: { u: Usuario }) {
  const s = useUsuario(u);
  return (
    <li className={`rounded-2xl border p-4 flex flex-col gap-3 ${s.editing ? "bg-primary/5 border-primary/30" : "bg-white border-border"}`}>
      {s.editing ? (
        <FormEdicao u={u} s={s} />
      ) : (
        <>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex flex-col gap-0.5">
              <p className="text-sm font-semibold text-foreground leading-tight">{u.name || "—"}</p>
              <p className="text-xs text-muted break-all">{u.email}</p>
              <Telefone phone={u.phone} />
            </div>
            <div className="shrink-0">
              <RoleSelector userId={u.id} currentRole={u.role} isSelf={u.isSelf} />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
            <span>{u._count.enrollments} {u._count.enrollments === 1 ? "matrícula" : "matrículas"}</span>
            <span>desde {u.cadastro}</span>
            <EmailVerificado ok={u.emailVerified} comTexto />
          </div>
          <Selos u={u} />
          <ResultadoAcesso s={s} />
          <Botoes u={u} s={s} />
        </>
      )}
    </li>
  );
}

function Linha({ u }: { u: Usuario }) {
  const s = useUsuario(u);
  if (s.editing) {
    return (
      <tr className="bg-primary/5">
        <td colSpan={6} className="px-4 py-4"><FormEdicao u={u} s={s} /></td>
      </tr>
    );
  }
  return (
    <tr className="hover:bg-background/50 transition-colors align-top">
      <td className="px-4 py-3.5">
        <div className="flex flex-col gap-1 max-w-sm">
          <div>
            <p className="text-sm font-medium text-foreground leading-tight">{u.name || "—"}</p>
            <p className="text-xs text-muted break-all">{u.email}</p>
            <Telefone phone={u.phone} />
          </div>
          <Selos u={u} />
          <ResultadoAcesso s={s} />
        </div>
      </td>
      <td className="px-4 py-3.5"><RoleSelector userId={u.id} currentRole={u.role} isSelf={u.isSelf} /></td>
      <td className="px-4 py-3.5"><EmailVerificado ok={u.emailVerified} /></td>
      <td className="px-4 py-3.5 text-sm text-foreground tabular-nums">{u._count.enrollments}</td>
      <td className="px-4 py-3.5 text-xs text-muted whitespace-nowrap">{u.cadastro}</td>
      <td className="px-4 py-3.5"><Botoes u={u} s={s} compacto /></td>
    </tr>
  );
}

export function UserList({ users }: { users: Usuario[] }) {
  return (
    <>
      {/* Celular e tablet */}
      <ul className="lg:hidden grid grid-cols-1 md:grid-cols-2 gap-3">
        {users.map((u) => <Cartao key={u.id} u={u} />)}
      </ul>

      {/* Computador — sem overflow-hidden para o menu de tipo não ser cortado */}
      <div className="hidden lg:block bg-white rounded-2xl border border-border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-background/50">
              {["Usuário", "Tipo", "E-mail", "Matrículas", "Cadastro", ""].map((h, i) => (
                <th
                  key={i}
                  className={`text-left text-xs font-semibold text-muted px-4 py-3 ${i === 0 ? "rounded-tl-2xl" : ""} ${i === 5 ? "rounded-tr-2xl" : ""}`}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {users.map((u) => <Linha key={u.id} u={u} />)}
          </tbody>
        </table>
      </div>
    </>
  );
}
