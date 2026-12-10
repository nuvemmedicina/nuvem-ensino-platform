import Link from "next/link";
import { Flame, Gift } from "lucide-react";
import { useTranslations } from "next-intl";
import type { EstatisticasAluno } from "@/lib/gamification";
import { BarraNivel, FaixaSemana } from "./ProgressoPanel";
import { SeloNivel } from "./SelosGamificacao";

/**
 * Resumo do progresso na tela inicial: nível, ofensiva com a semana e o aviso
 * de medalhas novas. O detalhe completo fica em Conquistas.
 */
export function ResumoProgresso({ stats }: { stats: EstatisticasAluno }) {
  const t = useTranslations("novaArea.componentes.progresso");
  const { ofensiva, totalAResgatar } = stats;

  return (
    <section aria-labelledby="resumo-progresso" className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between">
        <h2 id="resumo-progresso" className="font-sans text-lg font-semibold text-foreground">
          {t("titulo")}
        </h2>
        <Link href="/dashboard/certificados" className="font-sans text-sm text-primary hover:underline">
          {t("verConquistas")}
        </Link>
      </div>

      <div className="bg-surface border border-border rounded-2xl p-5 grid gap-6 md:grid-cols-[1fr_auto_1.2fr] items-center">
        <div className="flex items-center gap-4">
          <SeloNivel numero={stats.nivel.numero} tamanho={56} />
          <div className="flex-1 min-w-0">
            <BarraNivel stats={stats} />
          </div>
        </div>

        <div className="hidden md:block w-px self-stretch bg-border/60" aria-hidden="true" />

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="font-sans text-4xl font-bold text-foreground tabular-nums leading-none">{ofensiva.atual}</span>
            <span className="flex flex-col">
              <Flame
                className={`w-5 h-5 ${ofensiva.atual > 0 ? "text-orange-500" : "text-muted"}`}
                aria-hidden="true"
              />
              <span className="font-sans text-[11px] text-muted leading-tight">{t("dias", { count: ofensiva.atual })}</span>
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <FaixaSemana semana={ofensiva.semana} compacta />
          </div>
        </div>
      </div>

      {totalAResgatar > 0 && (
        <Link
          href="/dashboard/certificados"
          className="flex items-center gap-3 bg-amber-50 border border-amber-300 rounded-2xl px-5 py-3.5 hover:border-amber-400"
        >
          <span className="w-9 h-9 rounded-full bg-amber-500 text-white flex items-center justify-center shrink-0 animate-medalha">
            <Gift className="w-4 h-4" aria-hidden="true" />
          </span>
          <span className="flex-1 font-sans text-sm font-semibold text-amber-900">
            {t("novasAviso", { count: totalAResgatar })}
          </span>
          <span className="font-sans text-sm font-semibold text-amber-800">{t("resgatar")} →</span>
        </Link>
      )}
    </section>
  );
}
