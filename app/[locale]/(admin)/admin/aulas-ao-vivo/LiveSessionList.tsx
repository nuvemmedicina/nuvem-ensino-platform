"use client";

import { useState } from "react";
import { deleteLiveSession, updateLiveSession } from "./actions";
import { Trash2, Video, MapPin, Pencil, X, Check, PlayCircle, Plus, Loader2, AlertTriangle, Bell } from "lucide-react";
import { LiveSessionImageUpload } from "./LiveSessionImageUpload";
import LiveSessionForm from "./LiveSessionForm";

type Session = {
  id: string;
  title: string;
  description: string | null;
  startAt: Date;
  endAt: Date;
  meetUrl: string | null;
  location: string | null;
  recordingUrl: string | null;
  thumbnailUrl: string | null;
  reminder24h: boolean;
  reminder1h: boolean;
  courseId: string;
  course: { title: string; slug: string };
};

type Aba = "proximas" | "realizadas" | "sem-gravacao";

const TZ = "America/Sao_Paulo";
const POR_PAGINA = 20;

const inputClass =
  "w-full min-w-0 px-3 py-2 rounded-lg border border-border bg-white text-sm text-foreground placeholder:text-muted/50 focus:outline-none focus:border-primary/50";
const labelClass = "block text-[11px] font-semibold text-muted uppercase tracking-wider mb-1";

// Data e hora no horário de Brasília, para os campos do formulário (as ações gravam como BRT).
const fmtISO = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
const fmtHM = new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false });
const fmtDia = new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, day: "2-digit" });
const fmtMes = new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, month: "short" });
const fmtSemana = new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, weekday: "short" });
const fmtAno = new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, year: "numeric" });

/** Dias de calendário (BRT) entre hoje e a data. */
function diasAte(d: Date, agora: number) {
  const a = Date.parse(fmtISO.format(new Date(agora)));
  const b = Date.parse(fmtISO.format(d));
  return Math.round((b - a) / 86_400_000);
}

function quando(d: Date, agora: number) {
  const n = diasAte(d, agora);
  if (n === 0) return { texto: "Hoje", cor: "bg-red-50 text-red-700 border-red-200" };
  if (n === 1) return { texto: "Amanhã", cor: "bg-amber-50 text-amber-800 border-amber-200" };
  if (n > 1 && n <= 7) return { texto: `em ${n} dias`, cor: "bg-sky-50 text-sky-800 border-sky-200" };
  return null;
}

export default function LiveSessionList({
  sessions,
  courses,
  agora: agoraIso,
}: {
  sessions: Session[];
  courses: { id: string; title: string; slug: string }[];
  agora: string;
}) {
  const agora = new Date(agoraIso).getTime();
  const [aba, setAba] = useState<Aba>("proximas");
  const [curso, setCurso] = useState("");
  const [criando, setCriando] = useState(false);
  const [limite, setLimite] = useState(POR_PAGINA);

  const doCurso = curso ? sessions.filter((s) => s.courseId === curso) : sessions;
  // Próxima = ainda não terminou (uma aula em andamento continua aqui).
  const proximas = doCurso.filter((s) => new Date(s.endAt).getTime() > agora);
  const realizadas = doCurso.filter((s) => new Date(s.endAt).getTime() <= agora).reverse();
  const semGravacao = realizadas.filter((s) => !s.recordingUrl);

  const lista = aba === "proximas" ? proximas : aba === "realizadas" ? realizadas : semGravacao;
  const visiveis = lista.slice(0, limite);

  const cursosComSessao = courses.filter((c) => sessions.some((s) => s.courseId === c.id));
  // Cursos que só têm sessões antigas (despublicados) não estão em `courses`.
  for (const s of sessions) {
    if (!cursosComSessao.some((c) => c.id === s.courseId)) cursosComSessao.push({ id: s.courseId, title: s.course.title, slug: s.course.slug });
  }

  const abas: { id: Aba; label: string; n: number; alerta?: boolean }[] = [
    { id: "proximas", label: "Próximas", n: proximas.length },
    { id: "realizadas", label: "Realizadas", n: realizadas.length },
    { id: "sem-gravacao", label: "Sem gravação", n: semGravacao.length },
  ];

  return (
    <div className="flex flex-col gap-4">
      {/* Nova sessão */}
      {criando ? (
        <div className="bg-white border border-primary/30 rounded-2xl p-5 sm:p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-semibold text-foreground">Nova sessão</h2>
            <button onClick={() => setCriando(false)} aria-label="Fechar" className="p-1.5 rounded-lg text-muted hover:text-foreground hover:bg-border/50">
              <X className="w-4 h-4" />
            </button>
          </div>
          <LiveSessionForm courses={courses} onCriada={() => { setCriando(false); setAba("proximas"); }} />
        </div>
      ) : (
        <button
          onClick={() => setCriando(true)}
          className="self-start inline-flex items-center gap-2 text-sm font-semibold px-4 py-2.5 rounded-xl bg-primary text-white hover:bg-primary-dark transition-colors"
        >
          <Plus className="w-4 h-4" />
          Nova sessão
        </button>
      )}

      {/* Abas + curso */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex flex-wrap gap-1.5">
          {abas.map((a) => {
            const ativa = aba === a.id;
            return (
              <button
                key={a.id}
                onClick={() => { setAba(a.id); setLimite(POR_PAGINA); }}
                className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg transition-colors ${
                  ativa
                    ? a.alerta ? "bg-amber-600 text-white" : "bg-primary text-white"
                    : a.alerta
                      ? "bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100"
                      : "text-muted hover:text-foreground bg-white border border-border"
                }`}
              >
                {a.label}
                <span className={`tabular-nums ${ativa ? "text-white/80" : "opacity-70"}`}>{a.n}</span>
              </button>
            );
          })}
        </div>
        {cursosComSessao.length > 1 && (
          <select
            value={curso}
            onChange={(e) => { setCurso(e.target.value); setLimite(POR_PAGINA); }}
            aria-label="Curso"
            className="sm:ml-auto sm:w-72 text-sm px-3 py-2 rounded-xl border border-border bg-white text-foreground focus:outline-none focus:border-primary/50"
          >
            <option value="">Todos os cursos</option>
            {cursosComSessao.map((c) => (
              <option key={c.id} value={c.id}>{c.title}</option>
            ))}
          </select>
        )}
      </div>

      {aba === "sem-gravacao" && semGravacao.length > 0 && (
        <p className="text-xs text-muted">Aulas que já aconteceram sem link de gravação nesta tela. Se a gravação entrou como aula do curso, não precisa fazer nada.</p>
      )}

      {visiveis.length === 0 ? (
        <div className="bg-white rounded-2xl border border-border text-center text-muted py-12 px-4 text-sm">
          {aba === "proximas" ? "Nenhuma sessão agendada." : aba === "realizadas" ? "Nenhuma sessão realizada." : "Todas as aulas realizadas têm gravação."}
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {visiveis.map((s) => (
            <SessionCard key={s.id} session={s} agora={agora} passada={new Date(s.endAt).getTime() <= agora} />
          ))}
        </ul>
      )}

      {lista.length > visiveis.length && (
        <button
          onClick={() => setLimite((l) => l + POR_PAGINA)}
          className="self-center text-sm font-semibold text-primary px-4 py-2 rounded-xl border border-border bg-white hover:bg-background"
        >
          Mostrar mais {Math.min(POR_PAGINA, lista.length - visiveis.length)}
        </button>
      )}
    </div>
  );
}

function SessionCard({ session: s, agora, passada }: { session: Session; agora: number; passada: boolean }) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [thumbnailUrl, setThumbnailUrl] = useState(s.thumbnailUrl ?? "");

  const inicio = new Date(s.startAt);
  const fim = new Date(s.endAt);
  const emAndamento = inicio.getTime() <= agora && fim.getTime() > agora;
  const selo = emAndamento ? { texto: "Ao vivo agora", cor: "bg-red-600 text-white border-red-600" } : passada ? null : quando(inicio, agora);
  const anoDiferente = fmtAno.format(inicio) !== fmtAno.format(new Date(agora));

  async function handleSubmit(formData: FormData) {
    formData.set("thumbnailUrl", thumbnailUrl);
    setSaving(true);
    setError("");
    try {
      await updateLiveSession(s.id, formData);
      setEditing(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível salvar.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!confirm(`Excluir a sessão "${s.title}" (${fmtDia.format(inicio)}/${fmtMes.format(inicio).replace(".", "")})? Ela some da agenda dos alunos e não dá para desfazer.`)) return;
    setDeleting(true);
    try {
      await deleteLiveSession(s.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível excluir.");
      setDeleting(false);
    }
  }

  if (editing) {
    return (
      <li className="bg-white border border-primary/30 rounded-2xl p-4 sm:p-5">
        <p className="text-[11px] text-primary font-semibold uppercase tracking-wide mb-3">{s.course.title}</p>
        <form action={handleSubmit} className="flex flex-col gap-3">
          <div>
            <label className={labelClass} htmlFor={`t-${s.id}`}>Título</label>
            <input id={`t-${s.id}`} name="title" defaultValue={s.title} required className={inputClass} />
          </div>
          <div>
            <label className={labelClass} htmlFor={`d-${s.id}`}>Descrição (opcional)</label>
            <textarea id={`d-${s.id}`} name="description" defaultValue={s.description ?? ""} rows={2} className={`${inputClass} resize-none`} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={labelClass} htmlFor={`dt-${s.id}`}>Data</label>
              <input id={`dt-${s.id}`} name="date" type="date" defaultValue={fmtISO.format(inicio)} required className={inputClass} />
            </div>
            <div className="grid grid-cols-2 gap-3 sm:col-span-2">
              <div>
                <label className={labelClass} htmlFor={`hi-${s.id}`}>Início (Brasília)</label>
                <input id={`hi-${s.id}`} name="startTime" type="time" defaultValue={fmtHM.format(inicio)} required className={inputClass} />
              </div>
              <div>
                <label className={labelClass} htmlFor={`hf-${s.id}`}>Fim (Brasília)</label>
                <input id={`hf-${s.id}`} name="endTime" type="time" defaultValue={fmtHM.format(fim)} required className={inputClass} />
              </div>
            </div>
          </div>
          <div>
            <label className={labelClass} htmlFor={`m-${s.id}`}>Link da aula</label>
            <input id={`m-${s.id}`} name="meetUrl" type="url" defaultValue={s.meetUrl ?? ""} placeholder="https://meet.google.com/..." className={inputClass} />
          </div>
          <div>
            <label className={labelClass} htmlFor={`l-${s.id}`}>Local (presencial)</label>
            <input id={`l-${s.id}`} name="location" defaultValue={s.location ?? ""} placeholder="Ex: NU.V.E.M Medicina, BH" className={inputClass} />
          </div>
          <div>
            <label className={labelClass} htmlFor={`r-${s.id}`}>Link da gravação (depois da aula)</label>
            <input
              id={`r-${s.id}`}
              name="recordingUrl"
              type="url"
              defaultValue={s.recordingUrl ?? ""}
              placeholder="https://drive.google.com/... ou YouTube..."
              className={inputClass}
              autoFocus={passada && !s.recordingUrl}
            />
            <p className="text-[11px] text-muted mt-1">Os alunos verão um botão &quot;Assistir gravação&quot;.</p>
          </div>
          <div>
            <span className={labelClass}>Imagem de capa</span>
            <LiveSessionImageUpload value={thumbnailUrl} onChange={setThumbnailUrl} />
          </div>
          {error && <p className="text-xs text-red-600">{error}</p>}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-lg bg-primary text-white hover:bg-primary-dark disabled:opacity-50 transition-colors"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
              {saving ? "Salvando…" : "Salvar"}
            </button>
            <button
              type="button"
              onClick={() => { setEditing(false); setError(""); }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-lg border border-border bg-white text-muted hover:text-foreground transition-colors"
            >
              <X className="w-3.5 h-3.5" />
              Cancelar
            </button>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li className={`bg-white border rounded-2xl p-4 flex gap-3 sm:gap-4 ${emAndamento ? "border-red-300" : "border-border"}`}>
      {/* Data */}
      <div className={`shrink-0 w-14 rounded-xl text-center py-2 ${passada ? "bg-background text-muted" : "bg-primary/10 text-primary"}`}>
        <p className="text-[10px] font-semibold uppercase leading-none">{fmtSemana.format(inicio).replace(".", "")}</p>
        <p className="text-xl font-bold leading-tight tabular-nums">{fmtDia.format(inicio)}</p>
        <p className="text-[10px] font-semibold uppercase leading-none">
          {fmtMes.format(inicio).replace(".", "")}{anoDiferente ? ` ${fmtAno.format(inicio).slice(2)}` : ""}
        </p>
      </div>

      <div className="flex-1 min-w-0 flex flex-col gap-1.5">
        <div className="min-w-0">
          <p className="text-[11px] text-primary font-semibold uppercase tracking-wide line-clamp-2">{s.course.title}</p>
          <p className="text-sm font-semibold text-foreground leading-snug [overflow-wrap:anywhere]">{s.title}</p>
        </div>

        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted tabular-nums">
          {fmtHM.format(inicio)} – {fmtHM.format(fim)} (Brasília)
          {selo && (
            <span className={`whitespace-nowrap text-[11px] font-semibold px-2 py-0.5 rounded-full border ${selo.cor}`}>{selo.texto}</span>
          )}
        </p>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          {s.meetUrl && !passada && (
            <a href={s.meetUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-primary hover:underline">
              <Video className="w-3.5 h-3.5" aria-hidden="true" /> Link da aula
            </a>
          )}
          {!s.meetUrl && !s.location && !passada && (
            <span className="inline-flex items-center gap-1 text-xs text-amber-700">
              <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" /> Sem link nem local
            </span>
          )}
          {s.location && (
            <span className="inline-flex items-center gap-1 text-xs text-muted">
              <MapPin className="w-3.5 h-3.5" aria-hidden="true" /> {s.location}
            </span>
          )}
          {s.recordingUrl ? (
            <a href={s.recordingUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-emerald-700 hover:underline">
              <PlayCircle className="w-3.5 h-3.5" aria-hidden="true" /> Gravação
            </a>
          ) : passada ? (
            <button onClick={() => setEditing(true)} className="inline-flex items-center gap-1 text-xs text-muted hover:text-primary hover:underline">
              <PlayCircle className="w-3.5 h-3.5" aria-hidden="true" /> Adicionar gravação
            </button>
          ) : null}
          {!passada && (
            <span className="inline-flex items-center gap-1.5 text-[11px] text-muted" title="Lembretes por e-mail">
              <Bell className="w-3.5 h-3.5" aria-hidden="true" />
              <span className={s.reminder24h ? "text-emerald-700 font-semibold" : ""}>24h {s.reminder24h ? "✓" : "pendente"}</span>
              <span className={s.reminder1h ? "text-emerald-700 font-semibold" : ""}>1h {s.reminder1h ? "✓" : "pendente"}</span>
            </span>
          )}
        </div>
        {error && <p className="text-xs text-red-600">{error}</p>}
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-1 shrink-0 -mr-1">
        <button
          onClick={() => setEditing(true)}
          className="p-2 rounded-lg text-muted hover:text-primary hover:bg-primary/10 transition-colors"
          aria-label="Editar sessão"
          title="Editar"
        >
          <Pencil className="w-4 h-4" />
        </button>
        <button
          onClick={handleDelete}
          disabled={deleting}
          className="p-2 rounded-lg text-muted hover:text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50"
          aria-label="Excluir sessão"
          title="Excluir"
        >
          {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
        </button>
      </div>
    </li>
  );
}
