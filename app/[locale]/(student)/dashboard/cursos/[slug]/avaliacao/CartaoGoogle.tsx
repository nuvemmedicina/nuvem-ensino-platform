import { Star } from "lucide-react";
import QRCode from "qrcode";
import { getTranslations } from "next-intl/server";

const GOOGLE_REVIEW_URL = "https://g.page/r/CQQmzgdp8IZoEAE/review";

/** Convite para avaliar a NU.V.E.M no Google, com QR para quem está no computador. */
export async function CartaoGoogle({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: "novaArea.paginas.avaliacao" });
  const qrGoogle = await QRCode.toString(GOOGLE_REVIEW_URL, {
    type: "svg",
    margin: 0,
    color: { dark: "#1d485e", light: "#ffffff" },
  });

  return (
    <section className="mt-12 rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/10 to-primary/5 p-6 sm:p-8">
      <div className="flex flex-col sm:flex-row items-center gap-6 sm:gap-8 text-center sm:text-left">
        <div className="flex-1 min-w-0">
          <div className="flex justify-center sm:justify-start gap-1 mb-3" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((i) => (
              <Star key={i} className="w-5 h-5 fill-amber-400 text-amber-400" />
            ))}
          </div>
          <h2 className="font-serif text-xl font-medium text-foreground mb-2">{t("googleTitulo")}</h2>
          <p className="font-sans text-sm text-muted leading-relaxed mb-5">{t("googleTexto")}</p>
          <a
            href={GOOGLE_REVIEW_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-3 font-sans text-base font-semibold pl-2 pr-6 py-2 rounded-full bg-primary text-white hover:bg-primary/90 transition-colors shadow-sm"
          >
            <span className="flex items-center justify-center w-9 h-9 rounded-full bg-white">
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
            </span>
            {t("avaliarGoogle")}
          </a>
        </div>
        <div className="hidden sm:flex flex-col items-center shrink-0">
          <div
            className="w-36 h-36 p-2 bg-white rounded-xl border border-border [&>svg]:w-full [&>svg]:h-full"
            role="img"
            aria-label={t("avaliarGoogle")}
            dangerouslySetInnerHTML={{ __html: qrGoogle }}
          />
          <p className="font-sans text-xs text-muted mt-2 max-w-[9rem] text-center">{t("googleQr")}</p>
        </div>
      </div>
    </section>
  );
}
