import Link from "next/link";
import { ArrowDown, ArrowUp, CheckCircle, ChevronLeft, ChevronRight, FileText, Lock, Info, Plus, Radio, Upload, Video } from "lucide-react";
import {
  createLessonUnderTopic,
  createModule,
  createTopic,
  deleteLesson,
  deleteModule,
  deleteTopic,
  moveLesson,
  moveModule,
  moveTopic,
  removeLessonVideo,
  updateLesson,
  updateModule,
  updateModuleReleaseDate,
  updateTopic,
  updateTopicApostila,
} from "./actions";
import { addOption, addQuestion, createQuiz, deleteQuestion, deleteQuiz } from "./quizActions";
import { ModuleInstructorSelector } from "./ModuleInstructorSelector";
import { LessonInstructorSelector } from "./LessonInstructorSelector";
import { DeleteButton } from "./DeleteButton";
import { BotaoConfirmar } from "./BotaoConfirmar";
import { MuxUploader } from "./MuxUploader";
import { RemoveVideoButton } from "./RemoveVideoButton";
import { ApostilaUploader } from "./ApostilaUploader";

/**
 * Aba Conteúdo da edição do curso: árvore à esquerda (só títulos) e o editor
 * de UM item à direita (módulo, tema ou aula), escolhido pela URL (?item=).
 * Antes, todas as aulas e questões eram montadas de uma vez.
 *
 * Tudo o que se clica tem cara de botão, e cada item mostra o próximo passo:
 * módulo pede tema, tema pede aula, aula pede vídeo. Criar um item já abre o
 * item novo (ver as ações), e o envio do vídeo fica no topo da aula.
 */

type Aula = {
  id: string;
  title: string;
  description: string | null;
  duration: number | null;
  type: string;
  videoUrl: string | null;
  audioUrl: string | null;
  muxAssetId: string | null;
  muxPlaybackId: string | null;
  isFree: boolean;
  instructors: { instructorId: string }[];
  quiz: {
    id: string;
    title: string;
    questions: { id: string; order: number; text: string; options: { id: string; text: string; isCorrect: boolean }[] }[];
  } | null;
};
type Tema = { id: string; title: string; apostilaUrl: string | null; lessons: Aula[] };
type Modulo = { id: string; title: string; releaseDate: Date | null; instructors: { instructorId: string }[]; topics: Tema[] };

const inputClass =
  "w-full px-3 py-2 rounded-lg border border-border bg-background text-sm text-foreground placeholder:text-muted/50 focus:outline-none focus:border-primary/50";
const labelClass = "block font-sans text-xs font-semibold text-muted uppercase tracking-wider mb-1.5";
// Botões em pílula, com 44 px de altura no mínimo, no padrão das listas do admin.
const btnPrimary =
  "inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-full bg-primary text-white font-sans text-sm font-semibold shadow-sm hover:bg-primary/90 transition-colors shrink-0";
const btnSecundario =
  "inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-full border border-primary/30 bg-white text-primary font-sans text-sm font-semibold hover:bg-primary/5 hover:border-primary/60 transition-colors shrink-0";
const btnGhost =
  "inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 rounded-full border border-border bg-white font-sans text-sm font-semibold text-foreground hover:border-primary/40 hover:text-primary transition-colors shrink-0";
const btnDanger =
  "inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 rounded-full border border-red-200 bg-white font-sans text-xs font-semibold text-red-700 hover:bg-red-50 transition-colors disabled:opacity-50";
// Linha de lista que leva a outro item: cartão inteiro clicável, com seta.
const itemLista =
  "group flex items-center gap-3 px-4 py-3 rounded-xl border border-border bg-white hover:border-primary/50 hover:bg-primary/5 transition-colors";
// Caixa do "próximo passo" de cada item.
const caixaPasso = "flex flex-col gap-3 rounded-2xl border border-primary/25 bg-primary/5 p-4 sm:p-5";
const btnSeta =
  "inline-flex items-center justify-center w-9 h-9 rounded-lg border border-border text-muted hover:text-foreground hover:border-primary/40 disabled:opacity-30 disabled:pointer-events-none";

/** Parte do título do módulo antes do separador (U+2014), como na árvore. */
function nomeCurto(titulo: string) {
  return titulo.split("\u2014")[0].trim();
}

function semVideo(a: Aula) {
  return !a.muxPlaybackId && !a.muxAssetId && !a.videoUrl;
}

export function ConteudoCurso({
  courseId,
  slug,
  modules,
  item,
  allInstructors,
}: {
  courseId: string;
  slug: string;
  modules: Modulo[];
  item: string | undefined;
  allInstructors: { id: string; name: string | null; title: string | null }[];
}) {
  const base = `/admin/cursos/${slug}?aba=conteudo`;
  const link = (tipo: "modulo" | "tema" | "aula", id: string) => `${base}&item=${tipo}:${id}`;
  const agora = new Date();

  // ── Item selecionado (padrão: primeiro módulo) ──
  const [tipoSel, idSel] = (item ?? "").split(":");
  const todasAulas = modules.flatMap((m) => m.topics.flatMap((t) => t.lessons.map((a) => ({ a, t, m }))));
  const aulaSel = tipoSel === "aula" ? todasAulas.find((x) => x.a.id === idSel) : undefined;
  const temaSel =
    tipoSel === "tema" ? modules.flatMap((m) => m.topics.map((t) => ({ t, m }))).find((x) => x.t.id === idSel) : undefined;
  const moduloSel = aulaSel || temaSel ? undefined : modules.find((m) => m.id === idSel) ?? modules[0];

  const setas = (
    acaoCima: () => Promise<void>,
    acaoBaixo: () => Promise<void>,
    primeiro: boolean,
    ultimo: boolean,
    nome: string,
    confirmar?: { cima: string; baixo: string },
  ) => (
    <div className="flex items-center gap-1.5">
      <form action={acaoCima}>
        <BotaoConfirmar className={btnSeta} disabled={primeiro} confirmar={confirmar?.cima} aria-label={`Mover ${nome} para cima`} title="Mover para cima">
          <ArrowUp className="w-4 h-4" aria-hidden="true" />
        </BotaoConfirmar>
      </form>
      <form action={acaoBaixo}>
        <BotaoConfirmar className={btnSeta} disabled={ultimo} confirmar={confirmar?.baixo} aria-label={`Mover ${nome} para baixo`} title="Mover para baixo">
          <ArrowDown className="w-4 h-4" aria-hidden="true" />
        </BotaoConfirmar>
      </form>
    </div>
  );

  // Mover módulo muda a ordem do curso para todos os alunos: pede confirmação
  const confirmarModulo = (i: number) => {
    const nome = (x: { title: string }) => `"${x.title.split("—")[0].trim()}"`;
    const aviso = "Os alunos passam a ver a nova ordem na hora.";
    return {
      cima: i > 0 ? `Mover ${nome(modules[i])} para antes de ${nome(modules[i - 1])}? ${aviso}` : "",
      baixo: i < modules.length - 1 ? `Mover ${nome(modules[i])} para depois de ${nome(modules[i + 1])}? ${aviso}` : "",
    };
  };

  return (
    <div className={modules.length > 0 ? "grid gap-6 lg:grid-cols-[minmax(0,18rem)_minmax(0,1fr)] items-start" : "flex flex-col gap-5"}>
      {/* ── Árvore ── */}
      {modules.length > 0 && (
      <nav aria-label="Módulos, temas e aulas" className="bg-surface border border-border rounded-2xl p-3 lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto">
        <ol className="flex flex-col gap-1">
          {modules.map((m, mi) => {
            const bloqueado = !!m.releaseDate && m.releaseDate > agora;
            const ativoM = moduloSel?.id === m.id;
            return (
              <li key={m.id}>
                <Link
                  href={link("modulo", m.id)}
                  scroll={false}
                  aria-current={ativoM ? "page" : undefined}
                  className={`flex items-start gap-2 px-2.5 py-2.5 rounded-xl font-sans text-sm font-semibold transition-colors ${ativoM ? "bg-primary text-white" : "text-foreground hover:bg-primary/5"}`}
                >
                  <span className={`w-5 shrink-0 tabular-nums ${ativoM ? "text-white/80" : "text-muted"}`}>{mi + 1}.</span>
                  <span className="flex-1 min-w-0">{m.title.split("—")[0].trim()}</span>
                  {bloqueado && <Lock className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${ativoM ? "text-white" : "text-amber-700"}`} aria-label="Ainda não liberado" />}
                </Link>
                <ol className="ml-5 border-l border-border pl-2 flex flex-col">
                  {m.topics.map((t) => {
                    const ativoT = temaSel?.t.id === t.id;
                    return (
                      <li key={t.id}>
                        <Link
                          href={link("tema", t.id)}
                          scroll={false}
                          aria-current={ativoT ? "page" : undefined}
                          className={`block px-2.5 py-2 rounded-xl font-sans text-xs font-semibold uppercase tracking-wide transition-colors ${ativoT ? "bg-primary text-white" : "text-muted hover:bg-primary/5 hover:text-foreground"}`}
                        >
                          {t.title}
                        </Link>
                        <ol className="flex flex-col">
                          {t.lessons.map((a) => {
                            const ativoA = aulaSel?.a.id === a.id;
                            return (
                              <li key={a.id}>
                                <Link
                                  href={link("aula", a.id)}
                                  scroll={false}
                                  aria-current={ativoA ? "page" : undefined}
                                  className={`flex items-start gap-1.5 px-2.5 py-2 rounded-xl font-sans text-[13px] transition-colors ${ativoA ? "bg-primary text-white font-semibold" : "text-foreground hover:bg-primary/5"}`}
                                >
                                  <span className="flex-1 min-w-0 leading-snug">{a.title.trim()}</span>
                                  {semVideo(a) ? (
                                    <span className="shrink-0 text-[11px] text-amber-800 bg-amber-100 rounded px-1">sem vídeo</span>
                                  ) : a.duration ? (
                                    <span className={`shrink-0 text-[11px] tabular-nums ${ativoA ? "text-white/80" : "text-muted"}`}>{a.duration}′</span>
                                  ) : null}
                                </Link>
                              </li>
                            );
                          })}
                        </ol>
                      </li>
                    );
                  })}
                </ol>
              </li>
            );
          })}
        </ol>
        {modules.length > 0 && (
          <form action={createModule.bind(null, courseId, slug)} className="flex flex-col gap-2 mt-3 pt-3 border-t border-border">
            <label htmlFor="novo-modulo" className={labelClass}>Novo módulo</label>
            <input id="novo-modulo" name="title" placeholder="Título do módulo" required className={inputClass} />
            <button type="submit" className={`${btnSecundario} w-full`}>
              <Plus className="w-4 h-4" aria-hidden="true" />
              Criar módulo
            </button>
          </form>
        )}
      </nav>
      )}

      {/* ── Editor do item escolhido ── */}
      <div className="flex flex-col gap-5 min-w-0">
        {moduloSel && (() => {
          const m = moduloSel;
          const i = modules.findIndex((x) => x.id === m.id);
          const bloqueado = !!m.releaseDate && m.releaseDate > agora;
          return (
            <section className="bg-surface border border-border rounded-2xl p-6 flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="font-sans text-xs font-bold uppercase tracking-widest text-muted">Módulo {i + 1}</p>
                <div className="flex items-center gap-2">
                  {setas(moveModule.bind(null, m.id, slug, "cima"), moveModule.bind(null, m.id, slug, "baixo"), i === 0, i === modules.length - 1, "o módulo", confirmarModulo(i))}
                  <DeleteButton
                    action={deleteModule.bind(null, m.id, slug)}
                    confirm={`Excluir o módulo "${m.title}" e todos os seus temas e aulas?`}
                    rotulo="Excluir módulo"
                    comTexto
                    className={btnDanger}
                  />
                </div>
              </div>

              <form action={updateModule.bind(null, m.id, slug)} className="flex flex-col gap-2">
                <label htmlFor="modulo-titulo" className={labelClass}>Título</label>
                <div className="flex gap-2">
                  <input id="modulo-titulo" name="title" defaultValue={m.title} required className={`${inputClass} font-semibold`} />
                  <button type="submit" className={btnPrimary}>Salvar</button>
                </div>
              </form>

              <form action={updateModuleReleaseDate.bind(null, m.id, slug)} className="flex flex-col gap-2">
                <label htmlFor="modulo-liberacao" className={labelClass}>Liberar em</label>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    id="modulo-liberacao"
                    name="releaseDate"
                    type="datetime-local"
                    defaultValue={m.releaseDate ? new Date(m.releaseDate).toISOString().slice(0, 16) : ""}
                    className={`${inputClass} max-w-xs`}
                  />
                  <button type="submit" className={btnGhost}>Salvar data</button>
                  {bloqueado && <span className="font-sans text-xs text-amber-800">Ainda não liberado para os alunos</span>}
                </div>
              </form>

              <div className="flex flex-col gap-2">
                <span className={labelClass}>Docentes do módulo</span>
                <ModuleInstructorSelector moduleId={m.id} courseSlug={slug} allInstructors={allInstructors} initialIds={m.instructors.map((x) => x.instructorId)} />
              </div>

              <div className="flex flex-col gap-3 pt-4 border-t border-border">
                <span className={labelClass}>Temas deste módulo ({m.topics.length})</span>
                {m.topics.length > 0 && (
                  <ul className="flex flex-col gap-2">
                    {m.topics.map((t) => (
                      <li key={t.id}>
                        <Link href={link("tema", t.id)} scroll={false} className={itemLista}>
                          <span className="flex-1 min-w-0 font-sans text-sm font-semibold text-foreground">{t.title}</span>
                          <span className="shrink-0 font-sans text-xs text-muted">
                            {t.lessons.length} {t.lessons.length === 1 ? "aula" : "aulas"}
                          </span>
                          <span className="shrink-0 inline-flex items-center gap-1 font-sans text-xs font-semibold text-primary">
                            Abrir
                            <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
                <form action={createTopic.bind(null, m.id, slug)} className={caixaPasso}>
                  <label htmlFor="novo-tema" className="font-sans text-sm font-semibold text-foreground">
                    {m.topics.length === 0 ? "Próximo passo: criar o primeiro tema" : "Adicionar um tema"}
                  </label>
                  {m.topics.length === 0 && (
                    <p className="font-sans text-xs text-muted -mt-1">As aulas ficam dentro dos temas. Crie o tema e, em seguida, a aula.</p>
                  )}
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input id="novo-tema" name="title" placeholder="Título do tema" required className={`${inputClass} flex-1`} />
                    <button type="submit" className={btnPrimary}>
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      Criar tema
                    </button>
                  </div>
                </form>
              </div>
            </section>
          );
        })()}

        {temaSel && (() => {
          const { t, m } = temaSel;
          const i = m.topics.findIndex((x) => x.id === t.id);
          return (
            <section className="bg-surface border border-border rounded-2xl p-6 flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Link href={link("modulo", m.id)} scroll={false} className={btnGhost}>
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  <span className="truncate max-w-[16rem]">{nomeCurto(m.title)}</span>
                </Link>
                <div className="flex items-center gap-2">
                  {setas(moveTopic.bind(null, t.id, slug, "cima"), moveTopic.bind(null, t.id, slug, "baixo"), i === 0, i === m.topics.length - 1, "o tema")}
                  <DeleteButton
                    action={deleteTopic.bind(null, t.id, slug)}
                    confirm={`Excluir o tema "${t.title}" e todas as suas aulas?`}
                    rotulo="Excluir tema"
                    comTexto
                    className={btnDanger}
                  />
                </div>
              </div>

              <p className="-mb-2 font-sans text-xs font-bold uppercase tracking-widest text-muted">Tema {i + 1}</p>

              <form action={updateTopic.bind(null, t.id, slug)} className="flex flex-col gap-2">
                <label htmlFor="tema-titulo" className={labelClass}>Título</label>
                <div className="flex gap-2">
                  <input id="tema-titulo" name="title" defaultValue={t.title} required className={`${inputClass} font-semibold`} />
                  <button type="submit" className={btnPrimary}>Salvar</button>
                </div>
              </form>

              <div className="flex flex-col gap-2">
                <span className={labelClass}>Apostila do tema</span>
                <ApostilaUploader moduleId={t.id} courseSlug={slug} currentUrl={t.apostilaUrl ?? null} updateAction={updateTopicApostila} />
              </div>

              <div className="flex flex-col gap-3 pt-4 border-t border-border">
                <span className={labelClass}>Aulas deste tema ({t.lessons.length})</span>
                {t.lessons.length > 0 && (
                  <ul className="flex flex-col gap-2">
                    {t.lessons.map((a) => (
                      <li key={a.id}>
                        <Link href={link("aula", a.id)} scroll={false} className={itemLista}>
                          <span className="flex-1 min-w-0 font-sans text-sm font-semibold text-foreground leading-snug">{a.title.trim()}</span>
                          {semVideo(a) ? (
                            <span className="shrink-0 font-sans text-[11px] font-semibold text-amber-800 bg-amber-100 rounded-full px-2 py-0.5">sem vídeo</span>
                          ) : a.duration ? (
                            <span className="shrink-0 font-sans text-xs text-muted tabular-nums">{a.duration} min</span>
                          ) : null}
                          <span className="shrink-0 inline-flex items-center gap-1 font-sans text-xs font-semibold text-primary">
                            Abrir
                            <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
                <form action={createLessonUnderTopic.bind(null, t.id, m.id, slug)} className={caixaPasso}>
                  <label htmlFor="nova-aula" className="font-sans text-sm font-semibold text-foreground">
                    {t.lessons.length === 0 ? "Próximo passo: criar a primeira aula" : "Adicionar uma aula"}
                  </label>
                  {t.lessons.length === 0 && (
                    <p className="font-sans text-xs text-muted -mt-1">Depois de criar, a aula abre já com o botão para enviar o vídeo.</p>
                  )}
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input id="nova-aula" name="title" placeholder="Título da aula" required className={`${inputClass} flex-1`} />
                    <button type="submit" className={btnPrimary}>
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      Criar aula
                    </button>
                  </div>
                </form>
              </div>
            </section>
          );
        })()}

        {aulaSel && (() => {
          const { a, t, m } = aulaSel;
          const i = t.lessons.findIndex((x) => x.id === a.id);
          const pos = todasAulas.findIndex((x) => x.a.id === a.id);
          const anterior = todasAulas[pos - 1]?.a;
          const proxima = todasAulas[pos + 1]?.a;
          const comVideoMux = !!a.muxAssetId;
          return (
            <section className="bg-surface border border-border rounded-2xl p-6 flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Link href={link("tema", t.id)} scroll={false} className={btnGhost}>
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  <span className="truncate max-w-[16rem]">{t.title}</span>
                </Link>
                <div className="flex items-center gap-2">
                  {setas(moveLesson.bind(null, a.id, slug, "cima"), moveLesson.bind(null, a.id, slug, "baixo"), i === 0, i === t.lessons.length - 1, "a aula")}
                  <DeleteButton action={deleteLesson.bind(null, a.id, slug)} confirm={`Excluir a aula "${a.title}"?`} rotulo="Excluir aula" comTexto className={btnDanger} />
                </div>
              </div>

              <p className="-mb-2 font-sans text-xs font-bold uppercase tracking-widest text-muted">
                {nomeCurto(m.title)} · Aula {i + 1}
              </p>

              {/* Vídeo: o passo principal da aula, por isso fica no topo. */}
              <div
                className={`flex flex-col gap-3 rounded-2xl border p-4 sm:p-5 ${
                  a.muxPlaybackId ? "border-green-200 bg-green-50/60" : a.muxAssetId ? "border-amber-200 bg-amber-50/60" : "border-primary/25 bg-primary/5"
                }`}
              >
                <div className="flex items-center gap-2">
                  <Upload className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                  <span className="font-sans text-sm font-semibold text-foreground">Vídeo da aula</span>
                </div>
                {a.muxPlaybackId ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <CheckCircle className="w-4 h-4 shrink-0 text-green-700" aria-hidden="true" />
                    <span className="font-sans text-sm font-semibold text-green-800">Vídeo ativo no player da plataforma</span>
                    <span className="font-sans text-xs text-muted font-mono">{a.muxPlaybackId.slice(0, 12)}…</span>
                    <RemoveVideoButton action={removeLessonVideo.bind(null, a.id, slug)} />
                  </div>
                ) : a.muxAssetId ? (
                  <p className="font-sans text-sm text-amber-800">
                    Processando no Mux… Recarregue a página em alguns minutos. Se continuar assim depois de meia hora, o aviso do Mux não chegou à plataforma.
                  </p>
                ) : (
                  <>
                    {a.videoUrl && (
                      <p className="inline-flex items-start gap-2 font-sans text-xs text-muted">
                        <Info className="w-4 h-4 shrink-0 text-primary" aria-hidden="true" />
                        Hoje esta aula toca pelo YouTube. Ao enviar o vídeo aqui, o player da plataforma passa a ser usado no lugar dele.
                      </p>
                    )}
                    <MuxUploader lessonId={a.id} />
                  </>
                )}
              </div>

              <form action={updateLesson.bind(null, a.id, slug)} className="flex flex-col gap-4">
                <div>
                  <label htmlFor="aula-titulo" className={labelClass}>Título</label>
                  <input id="aula-titulo" name="title" defaultValue={a.title} required className={`${inputClass} font-semibold`} />
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label htmlFor="aula-tipo" className={labelClass}>Tipo</label>
                    <select id="aula-tipo" name="type" defaultValue={a.type === "QUIZ" ? "VIDEO" : a.type} className={inputClass}>
                      <option value="VIDEO">Videoaula</option>
                      <option value="LIVE">Aula ao vivo</option>
                      <option value="TEXT">Leitura</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="aula-duracao" className={labelClass}>Duração</label>
                    {comVideoMux ? (
                      <p id="aula-duracao" className="font-sans text-sm text-foreground py-2">
                        {a.duration ? `${a.duration} min` : "—"} <span className="text-muted">· vem do vídeo</span>
                      </p>
                    ) : (
                      <div className="flex items-center gap-2">
                        <input id="aula-duracao" name="duration" type="number" min="0" step="1" defaultValue={a.duration ?? ""} className={inputClass} />
                        <span className="font-sans text-xs text-muted shrink-0">min</span>
                      </div>
                    )}
                  </div>
                  <label className="flex items-center gap-2 font-sans text-sm text-foreground cursor-pointer sm:mt-6">
                    <input type="checkbox" name="isFree" defaultChecked={a.isFree} className="accent-primary w-4 h-4" />
                    Aula gratuita
                  </label>
                </div>

                <div>
                  <label htmlFor="aula-youtube" className={labelClass}>Vídeo do YouTube (opcional, se não houver vídeo no Mux)</label>
                  <input id="aula-youtube" name="videoUrl" defaultValue={a.videoUrl ?? ""} placeholder="https://youtube.com/…" className={inputClass} />
                </div>
                <div>
                  <label htmlFor="aula-audio" className={labelClass}>Áudio da aula (URL do MP3, opcional)</label>
                  <input id="aula-audio" name="audioUrl" defaultValue={a.audioUrl ?? ""} className={inputClass} />
                </div>
                <div>
                  <label htmlFor="aula-descricao" className={labelClass}>Resumo da aula (aparece na aba Resumo)</label>
                  <textarea id="aula-descricao" name="description" defaultValue={a.description ?? ""} rows={6} className={`${inputClass} resize-y`} />
                </div>
                <div>
                  <button type="submit" className={btnPrimary}>Salvar dados da aula</button>
                </div>
              </form>

              <div className="flex flex-col gap-2 pt-4 border-t border-border">
                <span className={labelClass}>Docentes da aula</span>
                <LessonInstructorSelector lessonId={a.id} courseSlug={slug} allInstructors={allInstructors} initialIds={a.instructors.map((x) => x.instructorId)} />
              </div>

              <div className="flex flex-col gap-2 pt-4 border-t border-border">
                <span className={labelClass}>Quiz da aula (opcional)</span>
                {!a.quiz ? (
                  <form action={createQuiz.bind(null, a.id, slug)} className="flex gap-2">
                    <input name="title" placeholder="Título do quiz" required aria-label="Título do quiz" className={`${inputClass} flex-1`} />
                    <button type="submit" className={btnGhost}>
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      Criar quiz
                    </button>
                  </form>
                ) : (
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <span className="font-sans text-sm font-semibold text-foreground">{a.quiz.title}</span>
                      <DeleteButton action={deleteQuiz.bind(null, a.quiz.id, slug)} confirm={`Excluir o quiz "${a.quiz.title}" e todas as perguntas?`} rotulo="Excluir quiz" className={btnDanger} />
                    </div>
                    {a.quiz.questions.map((q) => (
                      <div key={q.id} className="border border-border rounded-lg p-3 flex flex-col gap-2">
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-sans text-sm text-foreground leading-snug flex-1">
                            {q.order}. {q.text}
                          </span>
                          <DeleteButton action={deleteQuestion.bind(null, q.id, slug)} confirm={`Excluir a pergunta "${q.text}"?`} rotulo="Excluir pergunta" className={btnDanger} />
                        </div>
                        <ul className="pl-3 flex flex-col gap-1">
                          {q.options.map((o) => (
                            <li key={o.id} className={`font-sans text-xs ${o.isCorrect ? "text-green-800 font-semibold" : "text-muted"}`}>
                              {o.isCorrect ? "✓" : "○"} {o.text}
                            </li>
                          ))}
                        </ul>
                        <form action={addOption.bind(null, q.id, slug)} className="flex gap-2">
                          <input name="text" placeholder="Texto da opção" required aria-label="Texto da opção" className={`${inputClass} flex-1 text-xs`} />
                          <label className="flex items-center gap-1.5 font-sans text-xs text-muted cursor-pointer shrink-0">
                            <input type="checkbox" name="isCorrect" className="accent-primary" />
                            Correta
                          </label>
                          <button type="submit" className={btnGhost}>
                            <Plus className="w-4 h-4" aria-hidden="true" />
                            Opção
                          </button>
                        </form>
                      </div>
                    ))}
                    <form action={addQuestion.bind(null, a.quiz.id, slug)} className="flex gap-2">
                      <input name="text" placeholder="Texto da pergunta" required aria-label="Texto da pergunta" className={`${inputClass} flex-1`} />
                      <button type="submit" className={btnGhost}>
                        <Plus className="w-4 h-4" aria-hidden="true" />
                        Pergunta
                      </button>
                    </form>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 pt-4 border-t border-border">
                {anterior ? (
                  <Link href={link("aula", anterior.id)} scroll={false} className={btnSecundario}>
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                    Aula anterior
                  </Link>
                ) : (
                  <span />
                )}
                {proxima && (
                  <Link href={link("aula", proxima.id)} scroll={false} className={btnSecundario}>
                    Próxima aula
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                )}
              </div>
            </section>
          );
        })()}

        {modules.length === 0 && (
          <section className="bg-surface border border-border rounded-2xl p-6 sm:p-8 flex flex-col gap-6">
            <div className="flex flex-col gap-1">
              <h2 className="font-sans text-lg font-semibold text-foreground">Este curso ainda não tem aulas</h2>
              <p className="font-sans text-sm text-muted">
                O conteúdo é organizado em módulo, tema e aula. Siga os passos abaixo: a cada um, a página abre o item criado já com o botão do passo seguinte.
              </p>
            </div>
            <ol className="grid gap-3 sm:grid-cols-4">
              {[
                ["1", "Criar o módulo", "por exemplo, Discussão de casos"],
                ["2", "Criar o tema", "dentro do módulo"],
                ["3", "Criar a aula", "dentro do tema"],
                ["4", "Enviar o vídeo", "no topo da aula"],
              ].map(([n, titulo, dica]) => (
                <li key={n} className={`flex gap-3 rounded-xl border p-3 ${n === "1" ? "border-primary bg-primary/5" : "border-border bg-white"}`}>
                  <span
                    className={`inline-flex items-center justify-center w-7 h-7 shrink-0 rounded-full font-sans text-sm font-bold ${
                      n === "1" ? "bg-primary text-white" : "bg-background text-muted border border-border"
                    }`}
                  >
                    {n}
                  </span>
                  <span className="flex flex-col">
                    <span className="font-sans text-sm font-semibold text-foreground">{titulo}</span>
                    <span className="font-sans text-xs text-muted">{dica}</span>
                  </span>
                </li>
              ))}
            </ol>
            <form action={createModule.bind(null, courseId, slug)} className={caixaPasso}>
              <label htmlFor="primeiro-modulo" className="font-sans text-sm font-semibold text-foreground">Título do primeiro módulo</label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input id="primeiro-modulo" name="title" placeholder="Título do módulo" required className={`${inputClass} flex-1`} />
                <button type="submit" className={btnPrimary}>
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  Criar módulo
                </button>
              </div>
            </form>
          </section>
        )}

        {modules.length > 0 && (
        <p className="font-sans text-xs text-muted flex flex-wrap gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1"><Video className="w-3.5 h-3.5" aria-hidden="true" /> número ao lado da aula = duração em minutos</span>
          <span className="inline-flex items-center gap-1"><Radio className="w-3.5 h-3.5" aria-hidden="true" /> “sem vídeo” = falta subir o vídeo</span>
          <span className="inline-flex items-center gap-1"><FileText className="w-3.5 h-3.5" aria-hidden="true" /> a apostila fica no tema</span>
        </p>
        )}
      </div>
    </div>
  );
}
