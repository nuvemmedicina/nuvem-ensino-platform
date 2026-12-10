import Link from "next/link";
import { useTranslations } from "next-intl";
import { Ticket } from "lucide-react";
import { PONTOS_POR_PCT, TETO_PCT, type SaldoPontos as Saldo } from "@/lib/pontos";

/** Saldo de pontos que vira desconto na compra de outro curso (lib/pontos.ts). */
export function SaldoPontos({ saldo }: { saldo: Saldo }) {
  const t = useTranslations("novaArea.componentes.pontos");
  const pontosTeto = TETO_PCT * PONTOS_POR_PCT;
  const pct = Math.min(100, Math.round((saldo.saldo / pontosTeto) * 100));
  const faltam = PONTOS_POR_PCT - (saldo.saldo % PONTOS_POR_PCT);

  return (
    <section aria-labelledby="saldo-pontos" className="bg-surface border border-border rounded-2xl p-5 sm:p-6 flex flex-col gap-4">
      <div className="flex items-start gap-4">
        <span className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
          <Ticket className="w-6 h-6" aria-hidden="true" />
        </span>
        <div className="flex-1 min-w-0">
          <h2 id="saldo-pontos" className="font-sans text-base font-semibold text-foreground">{t("titulo")}</h2>
          <p className="font-sans text-sm text-muted mt-0.5">{t("regra", { pontos: PONTOS_POR_PCT, teto: TETO_PCT })}</p>
        </div>
        <div className="text-right shrink-0">
          <p className="font-sans text-3xl font-bold text-foreground leading-none">{saldo.pctDisponivel}%</p>
          <p className="font-sans text-xs text-muted mt-1">{t("saldo", { saldo: saldo.saldo })}</p>
        </div>
      </div>

      <div>
        <div className="h-2.5 rounded-full bg-border/60 overflow-hidden" role="progressbar" aria-valuenow={saldo.pctDisponivel} aria-valuemin={0} aria-valuemax={TETO_PCT}>
          <div className="h-full rounded-full bg-emerald-500" style={{ width: `${pct}%` }} />
        </div>
        <p className="font-sans text-xs text-muted mt-2">
          {saldo.pctDisponivel >= TETO_PCT ? t("noTeto", { teto: TETO_PCT }) : t("proximo", { faltam, pct: saldo.pctDisponivel + 1 })}
        </p>
      </div>

      {saldo.vencendo > 0 && (
        <p className="font-sans text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
          {t("vencendo", { pontos: saldo.vencendo })}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-4">
        <p className="font-sans text-xs text-muted max-w-xl">{t("detalhes")}</p>
        {saldo.pctDisponivel > 0 && (
          <Link
            href="/cursos"
            className="inline-flex items-center min-h-[44px] px-5 rounded-full bg-primary text-white font-sans text-sm font-semibold hover:bg-primary/90"
          >
            {t("verCursos")}
          </Link>
        )}
      </div>
    </section>
  );
}
