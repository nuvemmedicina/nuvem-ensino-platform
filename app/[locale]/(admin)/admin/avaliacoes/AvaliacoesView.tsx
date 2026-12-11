import { Suspense } from "react";
import Link from "next/link";
import { Star, MessageSquareQuote, ThumbsUp, ThumbsDown, Users } from "lucide-react";
import { CabecalhoAdmin } from "@/components/admin/CabecalhoAdmin";
import { FiltroCurso } from "./FiltroCurso";

export type Resumo = {
  total: number;
  matriculas: number;
  /** instructor é null desde que a nota agregada saiu do formulário. */
  medias: { overall: number; content: number; instructor: number | null; platform: number } | null;
  recomendam: number;
};

export type Avaliacao = {
  id: string;
  aluno: string;
  email: string;
  curso: string;
  data: string;
  overall: number;
  content: number;
  instructor: number | null;
  platform: number;
  recomenda: boolean;
  highlight: string | null;
  suggestion: string | null;
};

export type PorCurso = { id: string; titulo: string; total: number; matriculas: number; media: number };

export type PorDocente = {
  id: string;
  nome: string;
  fotoUrl: string | null;
  total: number;
  media: number;
  sugestoes: { id: string; texto: string; aluno: string; curso: string; data: string }[];
};

export type PorAula = {
  id: string;
  titulo: string;
  modulo: string;
  uteis: number;
  naoUteis: number;
  comentarios: { id: string; texto: string; util: boolean; aluno: string; data: string }[];
};

type Props = {
  aba?: string;
  cursos: { id: string; title: string }[];
  courseId?: string;
  resumo: Resumo;
  porCurso: PorCurso[];
  porDocente: PorDocente[];
  porAula: PorAula[];
  avaliacoes: Avaliacao[];
};

const NOTAS: { chave: keyof NonNullable<Resumo["medias"]>; label: string }[] = [
  { chave: "overall", label: "Geral" },
  { chave: "content", label: "Conteúdo" },
  // Só aparece nas respostas anteriores à avaliação individual de docentes.
  { chave: "instructor", label: "Docentes (nota antiga)" },
  { chave: "platform", label: "Plataforma" },
];

function Estrelas({ nota, tamanho = 14 }: { nota: number; tamanho?: number }) {
  return (
    <span className="inline-flex gap-0.5 align-middle" aria-label={`${nota} de 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          width={tamanho}
          height={tamanho}
          strokeWidth={1.5}
          fill={nota >= i - 0.25 ? "#f59e0b" : "none"}
          stroke={nota >= i - 0.25 ? "#f59e0b" : "var(--color-border)"}
        />
      ))}
    </span>
  );
}

function Media({ label, valor }: { label: string; valor: number }) {
  return (
    <div>
      <div className="flex items-baseline justify-between mb-1.5">
        <span className="font-sans text-xs text-muted">{label}</span>
        <span className="font-sans text-sm font-bold text-foreground tabular-nums">
          {valor.toFixed(1).replace(".", ",")}
        </span>
      </div>
      <div className="h-1.5 rounded-full bg-border/60 overflow-hidden">
        <div className="h-full rounded-full bg-amber-500" style={{ width: `${(valor / 5) * 100}%` }} />
      </div>
    </div>
  );
}

const VISIVEIS = 3;

/** Mostra os primeiros comentários e guarda o resto num "ver mais". */
function ListaComentarios({ itens }: { itens: { id: string; texto: string; rodape: string; selo?: { texto: string; cor: string } }[] }) {
  const item = (c: (typeof itens)[number]) => (
    <li key={c.id}>
      <p className="text-[15px] text-foreground leading-relaxed [overflow-wrap:anywhere]">
        {c.selo && <span className={`text-[10px] font-bold uppercase tracking-widest mr-2 ${c.selo.cor}`}>{c.selo.texto}</span>}
        “{c.texto}”
      </p>
      <p className="text-xs text-muted mt-1">{c.rodape}</p>
    </li>
  );
  return (
    <>
      <ul className="space-y-3">{itens.slice(0, VISIVEIS).map(item)}</ul>
      {itens.length > VISIVEIS && (
        <details className="group mt-3">
          <summary className="list-none cursor-pointer text-sm font-semibold text-primary [&::-webkit-details-marker]:hidden">
            <span className="group-open:hidden">Ver mais {itens.length - VISIVEIS} comentário{itens.length - VISIVEIS !== 1 ? "s" : ""}</span>
            <span className="hidden group-open:inline">Mostrar menos</span>
          </summary>
          <ul className="space-y-3 mt-3">{itens.slice(VISIVEIS).map(item)}</ul>
        </details>
      )}
    </>
  );
}

function BlocoDocentes({ porDocente }: { porDocente: PorDocente[] }) {
  const totalNotas = porDocente.reduce((s, d) => s + d.total, 0);

  return (
    <div className="rounded-2xl border border-border bg-white overflow-hidden">
      <div className="px-5 py-4 border-b border-border">
        <p className="font-sans text-xs font-bold uppercase tracking-widest text-muted">
          Por docente · {totalNotas} nota{totalNotas !== 1 ? "s" : ""}
        </p>
        <p className="font-sans text-xs text-muted mt-0.5">
          Cada professor vê a própria média e estes comentários sem identificação.
        </p>
      </div>

      {porDocente.length === 0 ? (
        <p className="px-5 py-8 font-sans text-sm text-muted text-center">
          Nenhum docente avaliado ainda. O bloco aparece na página de avaliação do curso, abaixo das notas gerais.
        </p>
      ) : (
        <ul className="divide-y divide-border">
          {porDocente.map((d) => (
            <li key={d.id} className="px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl overflow-hidden bg-primary/10 border border-border shrink-0">
                  {d.fotoUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={d.fotoUrl} alt={d.nome} className="w-full h-full object-cover object-top" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-sans text-sm font-semibold text-foreground leading-tight">{d.nome}</p>
                  <p className="font-sans text-xs text-muted">
                    {d.total} nota{d.total !== 1 ? "s" : ""}
                    <span className="mx-1.5 text-border">·</span>
                    {d.sugestoes.length} comentário{d.sugestoes.length !== 1 ? "s" : ""}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className="block font-sans text-lg font-bold text-foreground tabular-nums leading-none">
                    {d.media.toFixed(1).replace(".", ",")}
                  </span>
                  <Estrelas nota={d.media} tamanho={11} />
                </div>
              </div>

              {d.sugestoes.length > 0 && (
                <div className="mt-3 border-t border-border/60 pt-3">
                  <ListaComentarios itens={d.sugestoes.map((s) => ({ id: s.id, texto: s.texto, rodape: `${s.aluno} · ${s.data}` }))} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function LinhaAula({ a }: { a: PorAula }) {
  return (
    <li className="px-5 py-4">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground [overflow-wrap:anywhere]">{a.titulo}</p>
          <p className="text-xs text-muted line-clamp-1">{a.modulo}</p>
        </div>
        <div className="flex items-center gap-3 shrink-0 text-xs font-semibold">
          <span className="inline-flex items-center gap-1 text-emerald-700">
            <ThumbsUp className="w-3.5 h-3.5" aria-hidden="true" /> {a.uteis}
          </span>
          <span className={`inline-flex items-center gap-1 ${a.naoUteis > 0 ? "text-red-600" : "text-muted"}`}>
            <ThumbsDown className="w-3.5 h-3.5" aria-hidden="true" /> {a.naoUteis}
          </span>
        </div>
      </div>
      {a.comentarios.length > 0 && (
        <div className="mt-3 border-t border-border/60 pt-3">
          <ListaComentarios
            itens={a.comentarios.map((c) => ({
              id: c.id,
              texto: c.texto,
              rodape: `${c.aluno} · ${c.data}`,
              selo: c.util ? { texto: "Gostou", cor: "text-emerald-600" } : { texto: "Faltou", cor: "text-red-600" },
            }))}
          />
        </div>
      )}
    </li>
  );
}

function BlocoAulas({ porAula }: { porAula: PorAula[] }) {
  const votos = porAula.reduce((s, a) => s + a.uteis + a.naoUteis, 0);
  // O que pede atenção: voto negativo ou comentário escrito.
  const atencao = porAula.filter((a) => a.naoUteis > 0 || a.comentarios.length > 0);
  const soPositivas = porAula.filter((a) => a.naoUteis === 0 && a.comentarios.length === 0);
  const negativas = porAula.filter((a) => a.naoUteis > 0).length;

  return (
    <div className="rounded-2xl border border-border bg-white overflow-hidden">
      <div className="px-5 py-4 border-b border-border">
        <p className="text-xs font-bold uppercase tracking-widest text-muted">
          Por aula · {votos} resposta{votos !== 1 ? "s" : ""}
        </p>
        <p className="text-xs text-muted mt-0.5">
          O joinha do fim da aula. Primeiro as aulas com voto negativo ou comentário.
        </p>
      </div>

      {porAula.length === 0 ? (
        <p className="px-5 py-8 text-sm text-muted text-center">
          Nenhuma resposta ainda. A pergunta aparece no fim de cada aula.
        </p>
      ) : (
        <>
          {negativas === 0 && (
            <p className="px-5 pt-4 text-sm text-emerald-700">Nenhuma aula recebeu voto negativo até agora.</p>
          )}
          {atencao.length > 0 && <ul className="divide-y divide-border">{atencao.map((a) => <LinhaAula key={a.id} a={a} />)}</ul>}
          {soPositivas.length > 0 && (
            <details className="group border-t border-border">
              <summary className="list-none cursor-pointer px-5 py-4 flex items-center justify-between gap-3 text-sm [&::-webkit-details-marker]:hidden">
                <span className="text-foreground">
                  <ThumbsUp className="inline w-4 h-4 text-emerald-600 mr-1.5 -mt-0.5" aria-hidden="true" />
                  {soPositivas.length} aula{soPositivas.length !== 1 ? "s" : ""} só com votos positivos
                </span>
                <span className="text-primary font-semibold shrink-0">
                  <span className="group-open:hidden">ver</span>
                  <span className="hidden group-open:inline">esconder</span>
                </span>
              </summary>
              <ul className="divide-y divide-border border-t border-border">{soPositivas.map((a) => <LinhaAula key={a.id} a={a} />)}</ul>
            </details>
          )}
        </>
      )}
    </div>
  );
}

type Aba = "docentes" | "aulas" | "sugestoes" | "respostas" | "cursos";

export function AvaliacoesView({ aba: abaParam, cursos, courseId, resumo, porCurso, porDocente, porAula, avaliacoes }: Props) {
  const taxa = resumo.matriculas > 0 ? (resumo.total / resumo.matriculas) * 100 : 0;
  const comentarios = avaliacoes.filter((a) => a.highlight || a.suggestion);
  const sugestoes = avaliacoes.filter((a) => a.suggestion);
  const notasDocentes = porDocente.reduce((s, d) => s + d.total, 0);
  const votosAula = porAula.reduce((s, a) => s + a.uteis + a.naoUteis, 0);

  const abas: { id: Aba; label: string; n: number }[] = [
    { id: "docentes", label: "Docentes", n: notasDocentes },
    { id: "aulas", label: "Aulas", n: votosAula },
    { id: "sugestoes", label: "Sugestões", n: sugestoes.length },
    { id: "respostas", label: "Respostas", n: avaliacoes.length },
    ...(!courseId && porCurso.length > 1 ? [{ id: "cursos" as const, label: "Por curso", n: porCurso.length }] : []),
  ];
  const aba: Aba = abas.some((a) => a.id === abaParam) ? (abaParam as Aba) : "docentes";
  const hrefAba = (id: Aba) => {
    const p = new URLSearchParams();
    if (courseId) p.set("courseId", courseId);
    if (id !== "docentes") p.set("aba", id);
    const qs = p.toString();
    return qs ? `?${qs}` : "?";
  };

  return (
    <div className="space-y-5">
      <CabecalhoAdmin
        titulo="Avaliações"
        subtitulo="O que os alunos responderam no formulário de avaliação do curso."
        icone={Star}
        destaques={resumo.total > 0 ? [{ rotulo: resumo.total === 1 ? "avaliação" : "avaliações", valor: resumo.total, tom: "ok" }] : []}
        acoes={
          <Suspense fallback={null}>
            <FiltroCurso cursos={cursos} courseId={courseId} />
          </Suspense>
        }
      />

      {resumo.total === 0 && porDocente.length === 0 && porAula.length === 0 ? (
        <div className="rounded-2xl border border-border bg-white px-6 py-12 text-center">
          <MessageSquareQuote className="w-8 h-8 text-muted/40 mx-auto mb-3" />
          <p className="text-sm font-medium text-foreground">Nenhuma avaliação recebida ainda</p>
          <p className="text-sm text-muted mt-1">
            {resumo.matriculas > 0
              ? `${resumo.matriculas} ${resumo.matriculas === 1 ? "aluno pode" : "alunos podem"} avaliar. O formulário fica em "Avaliação do curso", dentro da página do curso.`
              : "Ainda não há alunos matriculados neste recorte."}
          </p>
        </div>
      ) : (
        <>
          {/* Resumo */}
          {resumo.total > 0 && (
            <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-border bg-white p-4 sm:p-5">
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-2">Nota geral</p>
                <div className="flex items-baseline gap-1.5">
                  <p className="text-2xl sm:text-3xl font-bold text-foreground">{resumo.medias!.overall.toFixed(1).replace(".", ",")}</p>
                  <span className="text-sm text-muted">/ 5</span>
                </div>
                <div className="mt-1.5"><Estrelas nota={resumo.medias!.overall} /></div>
              </div>

              <div className="rounded-2xl border border-border bg-white p-4 sm:p-5">
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-2">Recomendariam</p>
                <p className="text-2xl sm:text-3xl font-bold text-foreground">{Math.round((resumo.recomendam / resumo.total) * 100)}%</p>
                <p className="text-xs text-muted mt-1">{resumo.recomendam} de {resumo.total} alunos</p>
              </div>

              <div className="rounded-2xl border border-border bg-white p-4 sm:p-5 col-span-2 lg:col-span-1">
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-2">Respostas</p>
                <p className="text-2xl sm:text-3xl font-bold text-foreground">{resumo.total}</p>
                <p className="text-xs text-muted mt-1 flex items-center gap-1">
                  <Users className="w-3 h-3 shrink-0" aria-hidden="true" />
                  {taxa.toFixed(0)}% de {resumo.matriculas} matriculados
                </p>
              </div>

              <div className="rounded-2xl border border-border bg-white p-4 sm:p-5 space-y-3 col-span-2 lg:col-span-1">
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted">Médias por eixo</p>
                {NOTAS.map((n) => {
                  const valor = resumo.medias![n.chave];
                  return valor === null ? null : <Media key={n.chave} label={n.label} valor={valor} />;
                })}
              </div>
            </div>
          )}

          {/* Abas */}
          <nav aria-label="Seções" className="flex flex-wrap gap-1.5">
            {abas.map((a) => {
              const ativa = a.id === aba;
              return (
                <Link
                  key={a.id}
                  href={hrefAba(a.id)}
                  scroll={false}
                  aria-current={ativa ? "page" : undefined}
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg transition-colors ${
                    ativa ? "bg-primary text-white" : "text-muted hover:text-foreground bg-white border border-border"
                  }`}
                >
                  {a.label}
                  <span className={`tabular-nums ${ativa ? "text-white/80" : "text-muted/70"}`}>{a.n}</span>
                </Link>
              );
            })}
          </nav>

          {aba === "docentes" && <BlocoDocentes porDocente={porDocente} />}

          {aba === "aulas" && <BlocoAulas porAula={porAula} />}

          {aba === "sugestoes" && (
            <div className="rounded-2xl border border-border bg-white overflow-hidden">
              <div className="px-5 py-4 border-b border-border">
                <p className="text-xs font-bold uppercase tracking-widest text-muted">Sugestões de melhoria · {sugestoes.length}</p>
                <p className="text-xs text-muted mt-0.5">O que os alunos escreveram quando perguntados como melhorar o curso.</p>
              </div>
              {sugestoes.length === 0 ? (
                <p className="px-5 py-8 text-sm text-muted text-center">Nenhum aluno escreveu sugestão ainda.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {sugestoes.map((a) => (
                    <li key={a.id} className="px-5 py-4">
                      <p className="text-[15px] text-foreground leading-relaxed [overflow-wrap:anywhere]">“{a.suggestion}”</p>
                      <p className="text-xs text-muted mt-2">
                        {a.aluno} <span className="mx-1.5 text-border">·</span> {a.curso}
                        <span className="mx-1.5 text-border">·</span> {a.data}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {aba === "cursos" && (
            <div className="rounded-2xl border border-border bg-white overflow-hidden">
              <ul className="divide-y divide-border">
                {porCurso.map((c) => (
                  <li key={c.id} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                    <Link href={`?courseId=${c.id}`} className="flex-1 min-w-0 text-sm text-foreground hover:text-primary [overflow-wrap:anywhere]">
                      {c.titulo}
                    </Link>
                    <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                      <span className="text-sm text-muted tabular-nums whitespace-nowrap">
                        {c.total} <span className="text-muted/60">de {c.matriculas}</span>
                      </span>
                      <span className="inline-flex items-center gap-2 whitespace-nowrap">
                        <span className="text-sm font-semibold text-foreground tabular-nums">{c.media.toFixed(1).replace(".", ",")}</span>
                        <Estrelas nota={c.media} tamanho={12} />
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {aba === "respostas" && (
            <div className="rounded-2xl border border-border bg-white overflow-hidden">
              <div className="px-5 py-4 border-b border-border">
                <p className="text-xs font-bold uppercase tracking-widest text-muted">Respostas · {avaliacoes.length}</p>
                <p className="text-xs text-muted mt-0.5">{comentarios.length} de {resumo.total} trazem comentário escrito.</p>
              </div>
              {avaliacoes.length === 0 ? (
                <p className="px-5 py-8 text-sm text-muted text-center">Nenhuma resposta neste recorte.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {avaliacoes.map((a) => (
                    <li key={a.id} className="px-5 py-4">
                      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-foreground">{a.aluno}</p>
                          <p className="text-xs text-muted break-all">{a.email}</p>
                          <p className="text-xs text-muted line-clamp-2">{a.curso}</p>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span
                            className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                              a.recomenda ? "text-emerald-700 bg-emerald-50 border-emerald-200" : "text-red-600 bg-red-50 border-red-200"
                            }`}
                          >
                            {a.recomenda ? <ThumbsUp className="w-3 h-3" /> : <ThumbsDown className="w-3 h-3" />}
                            {a.recomenda ? "Recomendaria" : "Não recomendaria"}
                          </span>
                          <span className="text-xs text-muted whitespace-nowrap">{a.data}</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 min-[400px]:grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-2 mt-3">
                        {NOTAS.map((n) => {
                          const nota = a[n.chave];
                          return nota === null ? null : (
                            <div key={n.chave} className="flex items-center justify-between gap-2">
                              <span className="text-xs text-muted">{n.label}</span>
                              <Estrelas nota={nota} tamanho={12} />
                            </div>
                          );
                        })}
                      </div>

                      {(a.highlight || a.suggestion) && (
                        <div className="mt-3 space-y-2 border-t border-border/60 pt-3">
                          {a.highlight && (
                            <p className="text-sm text-foreground leading-snug [overflow-wrap:anywhere]">
                              <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-600 mr-2">Gostou</span>
                              {a.highlight}
                            </p>
                          )}
                          {a.suggestion && (
                            <p className="text-sm text-foreground leading-snug [overflow-wrap:anywhere]">
                              <span className="text-[10px] font-bold uppercase tracking-widest text-primary mr-2">Sugere</span>
                              {a.suggestion}
                            </p>
                          )}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
