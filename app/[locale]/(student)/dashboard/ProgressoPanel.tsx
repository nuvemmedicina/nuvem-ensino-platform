import { Award, Check, Flame, Star } from "lucide-react";
import type { DiaSemana, EstatisticasAluno, Medalha } from "@/lib/gamification";
import { useLocale, useTranslations } from "next-intl";
import { BotaoResgatar } from "./BotaoResgatar";
import { SeloMedalha, SeloNivel, corDaMedalha } from "./SelosGamificacao";

/**
 * Bloco de progresso do aluno, no espírito do Google Skills e do Duolingo:
 * nível com barra até o próximo, ofensiva com a faixa dos últimos 7 dias e
 * medalhas em degraus, com as recém-conquistadas destacadas até o aluno
 * resgatá-las.
 *
 * Só aparece quando já existe alguma atividade: antes disso seria uma tela
 * cheia de zeros, que desmotiva em vez de motivar.
 */

function useNum() {
  const locale = useLocale();
  return (n: number) => n.toLocaleString(locale === "pt" ? "pt-BR" : locale === "es" ? "es-ES" : "en-US");
}

/** Os 7 círculos da semana, como no Google Skills. */
export function FaixaSemana({ semana, compacta = false }: { semana: DiaSemana[]; compacta?: boolean }) {
  const locale = useLocale();
  const dl = locale === "pt" ? "pt-BR" : locale === "es" ? "es-ES" : "en-US";
  const t = useTranslations("novaArea.componentes.progresso");
  const nomeDia = (dia: string) =>
    new Intl.DateTimeFormat(dl, { weekday: "short", timeZone: "UTC" })
      .format(new Date(`${dia}T12:00:00Z`))
      .replace(".", "");
  const nomeLongo = (dia: string) =>
    new Intl.DateTimeFormat(dl, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(
      new Date(`${dia}T12:00:00Z`),
    );

  return (
    <ol className={`flex justify-between ${compacta ? "gap-1.5" : "gap-2"}`} aria-label={t("semana")}>
      {semana.map((d) => (
        <li key={d.dia} className="flex flex-col items-center gap-1.5 min-w-0">
          <span
            title={nomeLongo(d.dia)}
            className={`rounded-full flex items-center justify-center ${compacta ? "w-6 h-6" : "w-8 h-8"} ${
              d.ativo
                ? "bg-primary text-white"
                : d.hoje
                  ? "border-2 border-primary/60 bg-surface"
                  : "border-2 border-dashed border-border bg-surface"
            }`}
          >
            {d.ativo && <Check className={compacta ? "w-3.5 h-3.5" : "w-4 h-4"} strokeWidth={3} aria-hidden="true" />}
            <span className="sr-only">
              {nomeLongo(d.dia)}: {d.ativo ? t("diaComEstudo") : t("diaSemEstudo")}
            </span>
          </span>
          <span
            className={`font-sans text-[11px] capitalize leading-none ${d.hoje ? "font-semibold text-foreground" : "text-muted"}`}
          >
            {d.hoje ? t("hoje") : nomeDia(d.dia)}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** Nível atual com a barra até o próximo. */
export function BarraNivel({ stats }: { stats: EstatisticasAluno }) {
  const t = useTranslations("novaArea.componentes.progresso");
  const num = useNum();
  const { nivel, xp } = stats;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3 flex-wrap">
        <p className="font-sans text-sm font-semibold text-foreground">
          {t("nivel", { n: nivel.numero })} · {t(`niveis.${nivel.numero}`)}
        </p>
        <p className="font-sans text-xs text-muted tabular-nums">{t("pontosValor", { pontos: num(xp) })}</p>
      </div>
      <div
        className="h-2 rounded-full bg-border/50 overflow-hidden"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={nivel.pct}
      >
        <div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(nivel.pct, 3)}%` }} />
      </div>
      <p className="font-sans text-xs text-muted">
        {nivel.proximo === null
          ? t("nivelMaximo")
          : t("faltamPontos", { pontos: num(nivel.proximo - xp), nome: t(`niveis.${nivel.numero + 1}`) })}
      </p>
    </div>
  );
}

function CartaoMedalha({ m }: { m: Medalha }) {
  const t = useTranslations("novaArea.componentes.progresso");
  const num = useNum();
  const nova = m.aResgatar.length > 0;
  const unico = m.degraus.length === 1;
  const cor = corDaMedalha(m.id);
  const meta = m.proximaMeta ?? m.degraus[m.degraus.length - 1];
  const pct = m.proximaMeta === null ? 100 : Math.round((Math.min(m.valor, meta) / meta) * 100);

  // Etiqueta embaixo do selo, como o "10 dias" do Google
  const etiqueta = !m.conquistada
    ? t("bloqueada")
    : unico
      ? t("conquistada")
      : m.proximaMeta === null
        ? t("completa")
        : t("degrau", { n: m.nivel, total: m.degraus.length });

  return (
    <li
      className={`relative bg-surface border rounded-3xl px-4 pt-6 pb-5 flex flex-col items-center text-center gap-3 ${
        nova ? "border-amber-400 shadow-[0_0_0_3px_rgba(245,158,11,0.15)]" : "border-border"
      }`}
    >
      {nova && (
        <span className="absolute top-3 right-3 font-sans text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500 text-white">
          {t("nova")}
        </span>
      )}
      <div className="flex flex-col items-center">
        <SeloMedalha id={m.id} conquistada={m.conquistada} nova={nova} />
        <span
          className="relative -mt-3 font-sans text-xs font-semibold px-3 py-1 rounded-full bg-surface border-[3px] whitespace-nowrap"
          style={{ borderColor: m.conquistada ? cor : "var(--border)", color: m.conquistada ? "var(--foreground)" : "var(--muted)" }}
        >
          {etiqueta}
        </span>
      </div>

      <p className={`font-sans text-sm font-semibold leading-tight ${m.conquistada ? "text-foreground" : "text-muted"}`}>
        {t(`medalhas.${m.id}.nome`)}
      </p>

      {unico ? (
        <p className="font-sans text-xs text-muted leading-snug">{t(`medalhas.${m.id}.descricao`)}</p>
      ) : (
        <div className="w-full flex flex-col gap-1.5">
          <div className="h-2 rounded-full bg-border/40 overflow-hidden">
            <div className="h-full rounded-full" style={{ width: `${Math.max(pct, 2)}%`, background: cor }} />
          </div>
          <p className="font-sans text-xs text-muted tabular-nums">
            {m.proximaMeta === null
              ? t(`medalhas.${m.id}.meta`, { count: m.valor })
              : t("rumoA", { valor: num(m.valor), meta: t(`medalhas.${m.id}.meta`, { count: meta }) })}
          </p>
        </div>
      )}

      {nova && <BotaoResgatar id={m.id} rotulo={t("resgatar")} />}
    </li>
  );
}

export function ProgressoPanel({ stats }: { stats: EstatisticasAluno }) {
  const { detalhe, ofensiva, medalhas, totalAResgatar } = stats;
  const t = useTranslations("novaArea.componentes.progresso");
  const num = useNum();
  const feitas = medalhas.reduce((n, m) => n + m.nivel, 0);
  const total = medalhas.reduce((n, m) => n + m.degraus.length, 0);
  // Conquistadas primeiro (as novas na frente), depois as bloqueadas
  const ordenadas = [...medalhas].sort(
    (a, b) => Number(b.aResgatar.length > 0) - Number(a.aResgatar.length > 0) || Number(b.conquistada) - Number(a.conquistada),
  );

  return (
    <section className="px-4 lg:px-10 py-10 bg-background flex flex-col gap-4">
      <div className="flex items-baseline justify-between gap-4 flex-wrap">
        <h2 className="font-serif text-2xl font-medium text-foreground">{t("titulo")}</h2>
        <span className="font-sans text-xs text-muted">{t("conquistasContagem", { feitas, total })}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Nível e pontos */}
        <div className="bg-surface border border-border rounded-2xl px-5 py-5 flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <Star className="w-4 h-4 text-primary" aria-hidden="true" />
            <span className="font-sans text-[10px] font-bold uppercase tracking-wider text-muted">{t("pontos")}</span>
          </div>
          <div className="flex items-center gap-4">
            <SeloNivel numero={stats.nivel.numero} tamanho={84} />
            <div className="flex-1 min-w-0">
              <BarraNivel stats={stats} />
            </div>
          </div>
          <details className="group border-t border-border/60 pt-3">
            <summary className="font-sans text-xs text-primary cursor-pointer list-none hover:underline">
              {t("comoGanhei")}
            </summary>
            <div className="mt-3 space-y-1.5">
              {detalhe.map((d) => (
                <div key={d.chave} className="flex items-baseline justify-between gap-3">
                  <span className="font-sans text-xs text-muted truncate">
                    {t(`itens.${d.chave}`)}
                    <span className="text-muted/60"> ×{d.quantidade}</span>
                  </span>
                  <span className="font-sans text-xs font-semibold text-foreground tabular-nums shrink-0">
                    +{num(d.pontos)}
                  </span>
                </div>
              ))}
            </div>
          </details>
        </div>

        {/* Ofensiva */}
        <div className="bg-surface border border-border rounded-2xl px-5 py-5 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Flame
                  className={`w-4 h-4 ${ofensiva.atual > 0 ? "text-orange-500" : "text-muted"}`}
                  aria-hidden="true"
                />
                <span className="font-sans text-[10px] font-bold uppercase tracking-wider text-muted">
                  {t("ofensiva")}
                </span>
              </div>
              <p className="font-sans text-5xl font-bold text-foreground tabular-nums leading-none">
                {ofensiva.atual}
                <span className="font-sans text-base font-medium text-muted ml-1.5">
                  {t("dias", { count: ofensiva.atual })}
                </span>
              </p>
            </div>
            <div className="text-right">
              <p className="font-sans text-xs text-muted">{t("melhorSequencia")}</p>
              <p className="font-sans text-sm font-semibold text-foreground tabular-nums">
                {t("diasValor", { count: ofensiva.recorde })}
              </p>
              <p className="font-sans text-xs text-muted mt-1">{t("diasEstudados")}</p>
              <p className="font-sans text-sm font-semibold text-foreground tabular-nums">{ofensiva.diasAtivos}</p>
            </div>
          </div>
          <FaixaSemana semana={ofensiva.semana} />
          <p className="font-sans text-xs text-muted">
            {ofensiva.semana[6].ativo
              ? t("estudouHoje")
              : ofensiva.atual > 0
                ? t("manter")
                : ofensiva.diasAtivos > 0
                  ? t("interrompida")
                  : t("comecar")}
          </p>
        </div>
      </div>

      {/* Medalhas */}
      <div className="bg-surface border border-border rounded-2xl px-5 py-5 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-500" aria-hidden="true" />
            <span className="font-sans text-[10px] font-bold uppercase tracking-wider text-muted">{t("conquistas")}</span>
            {totalAResgatar > 0 && (
              <span className="font-sans text-xs font-semibold text-amber-700">
                · {t("novasContagem", { count: totalAResgatar })}
              </span>
            )}
          </div>
          {totalAResgatar > 1 && <BotaoResgatar rotulo={t("resgatarTodas")} destaque />}
        </div>
        <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {ordenadas.map((m) => (
            <CartaoMedalha key={m.id} m={m} />
          ))}
        </ul>
      </div>
    </section>
  );
}
