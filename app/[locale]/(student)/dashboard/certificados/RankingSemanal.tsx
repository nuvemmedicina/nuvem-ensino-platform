import { useTranslations } from "next-intl";
import { Medal } from "lucide-react";
import type { RankingTurma, LinhaRanking } from "@/lib/ranking";
import { RankingParticipar } from "./RankingParticipar";

const COR_PODIO = ["bg-amber-400 text-white", "bg-slate-400 text-white", "bg-orange-500 text-white"];

function Linha({ l, t }: { l: LinhaRanking; t: ReturnType<typeof useTranslations> }) {
  return (
    <li
      className={`flex items-center gap-3 px-3 py-2 rounded-xl ${l.souEu ? "bg-primary/10 ring-1 ring-primary/30" : ""}`}
    >
      <span
        className={`w-8 h-8 rounded-full flex items-center justify-center font-sans text-sm font-bold shrink-0 ${
          COR_PODIO[l.posicao - 1] ?? "bg-border/60 text-muted"
        }`}
      >
        {l.posicao}
      </span>
      <span className="flex-1 min-w-0 font-sans text-sm text-foreground truncate">
        {l.apelido}
        {l.souEu && <span className="text-primary font-semibold"> · {t("voce")}</span>}
      </span>
      <span className="font-sans text-sm font-semibold text-foreground tabular-nums">{t("pts", { pontos: l.pontos })}</span>
    </li>
  );
}

/** Ranking semanal por turma (lib/ranking.ts). */
export function RankingSemanal({
  rankings,
  participa,
  apelido,
  fimSemana,
}: {
  rankings: RankingTurma[];
  participa: boolean;
  apelido: string | null;
  /** Rótulo já formatado do dia em que o placar zera. */
  fimSemana: string;
}) {
  const t = useTranslations("novaArea.componentes.ranking");
  if (rankings.length === 0) return null;

  return (
    <section aria-labelledby="ranking" className="bg-surface border border-border rounded-2xl p-5 sm:p-6 flex flex-col gap-5">
      <div className="flex items-start gap-4">
        <span className="w-12 h-12 rounded-full bg-violet-100 text-violet-700 flex items-center justify-center shrink-0">
          <Medal className="w-6 h-6" aria-hidden="true" />
        </span>
        <div className="flex-1 min-w-0">
          <h2 id="ranking" className="font-sans text-base font-semibold text-foreground">{t("titulo")}</h2>
          <p className="font-sans text-sm text-muted mt-0.5">{t("subtitulo", { dia: fimSemana })}</p>
        </div>
      </div>

      <RankingParticipar participa={participa} apelido={apelido} />

      <div className={`grid grid-cols-1 gap-4 ${rankings.length > 1 ? "md:grid-cols-2" : ""}`}>
        {rankings.map((r) => (
          <div key={r.courseId} className="flex flex-col gap-2 min-w-0">
            {/* O nome do curso quebra em até duas linhas; com truncate, o texto sem quebra alargava a coluna e empurrava a página para os lados no celular. */}
            <p className="font-sans text-xs font-semibold uppercase tracking-wider text-muted line-clamp-2 break-words">{r.curso}</p>
            {r.top.length === 0 ? (
              <p className="font-sans text-sm text-muted py-4">{t("vazio")}</p>
            ) : (
              <ol className="flex flex-col gap-1">
                {r.top.map((l) => (
                  <Linha key={`${l.posicao}-${l.apelido}`} l={l} t={t} />
                ))}
                {r.eu && (
                  <>
                    <li aria-hidden="true" className="text-center text-muted/60 text-xs leading-none">⋯</li>
                    <Linha l={r.eu} t={t} />
                  </>
                )}
              </ol>
            )}
          </div>
        ))}
      </div>

      <p className="font-sans text-xs text-muted border-t border-border/60 pt-4">{t("regras")}</p>
    </section>
  );
}
