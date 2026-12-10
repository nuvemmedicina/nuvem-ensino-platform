import { prisma } from "@/lib/prisma";
import { CabecalhoAdmin, botaoCabecalho } from "@/components/admin/CabecalhoAdmin";
import Link from "next/link";
import { Armchair, BarChart2, BookOpen, ExternalLink, Eye, Pencil, PlayCircle, Plus, Search, Users } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { DeleteButton } from "./[slug]/DeleteButton";
import { DuplicateButton } from "./[slug]/DuplicateButton";
import { deleteCourse, duplicateCourse } from "./[slug]/actions";

/**
 * Lista de cursos do painel, uma aba por situação (disponíveis, rascunhos,
 * arquivados) e busca por curso ou professor, com os números que a
 * coordenação consulta (alunos ativos, vagas, aulas, preço) e as ações de
 * cada curso à mão.
 */

const SITUACOES = [
  { status: "PUBLISHED", titulo: "Disponíveis" },
  { status: "DRAFT", titulo: "Rascunhos" },
  { status: "ARCHIVED", titulo: "Arquivados" },
] as const;
type Status = (typeof SITUACOES)[number]["status"];

const MODALIDADE: Record<string, string> = { ONLINE: "Online", HANDS_ON: "Hands-on", HYBRID: "Híbrido" };

const iconeAcao =
  "inline-flex items-center justify-center w-10 h-10 rounded-full text-muted hover:text-primary hover:bg-primary/10";
const botaoAcao =
  "inline-flex items-center justify-center gap-1.5 min-h-[40px] px-2 sm:px-3.5 rounded-full border border-border bg-white text-sm whitespace-nowrap text-foreground hover:border-primary/40";

function semAcento(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

export default async function AdminCursosPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ situacao?: string; q?: string }>;
}) {
  const { locale } = await params;
  const { situacao: sit, q = "" } = await searchParams;
  const t = await getTranslations({ locale, namespace: "admin.courses" });
  const atual: Status = SITUACOES.some((s) => s.status === sit) ? (sit as Status) : "PUBLISHED";
  const busca = semAcento(q.trim());

  const courses = await prisma.course.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      slug: true,
      title: true,
      status: true,
      category: true,
      hours: true,
      price: true,
      salePrice: true,
      thumbnailUrl: true,
      startDateLabel: true,
      contentUrl: true,
      totalSeats: true,
      reservedSeats: true,
      instructor: { select: { user: { select: { name: true } } } },
      modules: { select: { topics: { select: { _count: { select: { lessons: true } } } } } },
      _count: {
        select: {
          enrollments: { where: { status: { in: ["ACTIVE", "COMPLETED"] } } },
          modules: true,
        },
      },
    },
  });

  const encontrados = busca
    ? courses.filter((c) => semAcento(`${c.title} ${c.instructor.user.name ?? ""} ${c.slug}`).includes(busca))
    : courses;
  const contagem = Object.fromEntries(
    SITUACOES.map((s) => [s.status, encontrados.filter((c) => c.status === s.status).length]),
  ) as Record<Status, number>;
  const lista = encontrados.filter((c) => c.status === atual);

  const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
  const href = (status: Status) => {
    const p = new URLSearchParams();
    if (status !== "PUBLISHED") p.set("situacao", status);
    if (q.trim()) p.set("q", q.trim());
    const qs = p.toString();
    return qs ? `?${qs}` : "?";
  };

  return (
    <div className="max-w-6xl flex flex-col gap-5">
      <CabecalhoAdmin
        titulo={t("title")}
        icone={BookOpen}
        destaques={SITUACOES.map((s) => ({ rotulo: s.titulo.toLowerCase(), valor: courses.filter((c) => c.status === s.status).length }))}
        acoes={
          <Link href="/admin/cursos/novo" className={botaoCabecalho}>
            <Plus className="w-4 h-4" aria-hidden="true" />
            {t("newCourse")}
          </Link>
        }
      />

      {/* Abas + busca */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <nav aria-label="Situação" className="flex flex-wrap gap-1.5">
          {SITUACOES.map((s) => {
            const ativa = s.status === atual;
            return (
              <Link
                key={s.status}
                href={href(s.status)}
                aria-current={ativa ? "page" : undefined}
                className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg transition-colors ${
                  ativa ? "bg-primary text-white" : "text-muted hover:text-foreground bg-white border border-border"
                }`}
              >
                {s.titulo}
                <span className={`tabular-nums ${ativa ? "text-white/80" : "text-muted/70"}`}>{contagem[s.status]}</span>
              </Link>
            );
          })}
        </nav>
        <form method="get" className="relative sm:ml-auto sm:w-72">
          {atual !== "PUBLISHED" && <input type="hidden" name="situacao" value={atual} />}
          <label htmlFor="busca-cursos" className="sr-only">Buscar curso</label>
          <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            id="busca-cursos"
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Buscar curso ou professor"
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-border text-sm text-foreground placeholder:text-muted/60 focus:outline-none focus:border-primary/50"
          />
        </form>
      </div>

      {lista.length === 0 ? (
        <div className="bg-white rounded-2xl border border-border text-center text-muted py-12 px-4 text-sm">
          {busca ? "Nenhum curso encontrado." : "Nenhum curso nesta situação."}
        </div>
      ) : (
        <ul className="bg-white border border-border rounded-2xl divide-y divide-border">
          {lista.map((course) => {
            const aulas = course.modules.reduce((s, m) => s + m.topics.reduce((ts, tp) => ts + tp._count.lessons, 0), 0);
            const alunos = course._count.enrollments;
            const cheio = Number(course.price);
            const preco = course.salePrice !== null ? Number(course.salePrice) : cheio;
            const promocao = course.salePrice !== null && preco < cheio;
            const conteudo = course.contentUrl && aulas === 0
              ? "link externo"
              : aulas === 0
                ? "nenhuma aula gravada"
                : `${course._count.modules} ${course._count.modules === 1 ? "módulo" : "módulos"} · ${aulas} ${aulas === 1 ? "aula" : "aulas"}`;
            const lotado = course.totalSeats !== null && course.reservedSeats >= course.totalSeats;

            return (
              <li key={course.id} className="flex flex-col lg:flex-row lg:items-center gap-3 lg:gap-4 px-4 sm:px-5 py-4">
                <div className="flex gap-3 sm:gap-4 flex-1 min-w-0">
                  <Link href={`/admin/cursos/${course.slug}`} className="relative w-14 h-[4.5rem] shrink-0 rounded-lg overflow-hidden bg-canvas" tabIndex={-1} aria-hidden="true">
                    {course.thumbnailUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={course.thumbnailUrl} alt="" className="absolute inset-0 w-full h-full object-cover" />
                    ) : (
                      <BookOpen className="absolute inset-0 m-auto w-5 h-5 text-white/40" />
                    )}
                  </Link>

                  <div className="flex-1 min-w-0 flex flex-col gap-1">
                    <Link href={`/admin/cursos/${course.slug}`} className="text-[15px] font-semibold text-foreground leading-snug hover:text-primary [overflow-wrap:anywhere]">
                      {course.title}
                    </Link>
                    <p className="text-xs sm:text-sm text-muted line-clamp-2">
                      {[course.instructor.user.name, MODALIDADE[course.category] ?? null, course.hours ? `${course.hours}h` : null, course.startDateLabel]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="w-4 h-4 text-muted" aria-hidden="true" />
                        {alunos} {alunos === 1 ? "aluno ativo" : "alunos ativos"}
                      </span>
                      {course.totalSeats !== null && (
                        <span className={`inline-flex items-center gap-1.5 ${lotado ? "text-amber-700 font-semibold" : ""}`}>
                          <Armchair className="w-4 h-4 text-muted" aria-hidden="true" />
                          {lotado ? "lotado" : `${course.reservedSeats} de ${course.totalSeats} vagas`}
                        </span>
                      )}
                      <span className={`inline-flex items-center gap-1.5 ${aulas === 0 && !course.contentUrl ? "text-muted" : ""}`}>
                        <PlayCircle className="w-4 h-4 text-muted" aria-hidden="true" />
                        {conteudo}
                      </span>
                      <span className="inline-flex items-baseline gap-1.5 tabular-nums">
                        {preco === 0 ? (
                          <span className="font-semibold text-sky-700">Gratuito</span>
                        ) : (
                          <span className="font-semibold text-primary">{brl.format(preco)}</span>
                        )}
                        {promocao && <span className="text-xs text-muted line-through">{brl.format(cheio)}</span>}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-2 lg:shrink-0">
                  <div className="grid grid-cols-3 sm:flex gap-2">
                    <Link
                      href={`/admin/cursos/${course.slug}`}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-2 sm:px-4 rounded-full bg-primary text-white text-sm font-semibold whitespace-nowrap hover:bg-primary/90"
                    >
                      <Pencil className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      Editar
                    </Link>
                    <Link href={`/admin/cursos/${course.slug}/inscritos`} className={botaoAcao}>
                      <Users className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      Inscritos
                    </Link>
                    <Link href={`/admin/cursos/${course.slug}/relatorio`} className={botaoAcao}>
                      <BarChart2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      Provas
                    </Link>
                  </div>
                  <div className="flex items-center justify-between sm:justify-start gap-1 border-t border-border/60 pt-2 sm:border-0 sm:pt-0">
                    <Link
                      href={`/dashboard/cursos/${course.slug}`}
                      target="_blank"
                      aria-label={`Ver "${course.title}" como aluno`}
                      title="Ver como aluno"
                      className={iconeAcao}
                    >
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    </Link>
                    <Link
                      href={`/cursos/${course.slug}`}
                      target="_blank"
                      aria-label={`Abrir a página pública de "${course.title}"`}
                      title="Página pública"
                      className={iconeAcao}
                    >
                      <ExternalLink className="w-4 h-4" aria-hidden="true" />
                    </Link>
                    <DuplicateButton action={duplicateCourse.bind(null, course.id)} className={iconeAcao} />
                    <DeleteButton
                      rotulo={`Excluir "${course.title}"`}
                      action={deleteCourse.bind(null, course.id)}
                      confirm={
                        alunos > 0
                          ? `⚠️ "${course.title}" tem ${alunos} aluno(s) ativo(s). Excluir removerá TODOS os dados permanentemente. Confirma?`
                          : `Excluir o curso "${course.title}"? Esta ação não pode ser desfeita.`
                      }
                      className="inline-flex items-center justify-center w-10 h-10 rounded-full text-muted hover:text-red-700 hover:bg-red-50"
                    />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
