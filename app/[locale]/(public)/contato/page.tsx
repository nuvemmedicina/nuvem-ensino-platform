import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { MAPA_URL } from "@/lib/mapa";

const EMAIL = "cursos@nuvemensino.com.br";
const WHATSAPP_URL = "https://wa.me/5531972291029";
const WHATSAPP_NUMERO = "(31) 97229-1029";
const MAPA_EMBED =
  "https://www.google.com/maps?q=Cl%C3%ADnica+NU.V.E.M+Medicina+BH,+R.+Cear%C3%A1,+600+-+Santa+Efig%C3%AAnia,+Belo+Horizonte+-+MG&z=16&output=embed";

const redes = [
  {
    label: "Instagram",
    handle: "@nuvemensino",
    href: "https://instagram.com/nuvemensino",
  },
  {
    label: "YouTube",
    handle: "@nuvemensino",
    href: "https://youtube.com/@nuvemensino",
  },
  {
    label: "Facebook",
    handle: "/nuvemensino",
    href: "https://facebook.com/nuvemensino",
  },
];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "contact.meta" });
  return {
    title: t("title"),
    description: t("description"),
    alternates: {
      canonical: locale === "en" ? "/en/contact" : locale === "es" ? "/es/contacto" : "/contato",
      languages: {
        pt: "/contato",
        en: "/en/contact",
        es: "/es/contacto",
        "x-default": "/contato",
      },
    },
    openGraph: {
      title: `${t("title")} | NU.V.E.M Ensino`,
      description: t("description"),
      url: locale === "en" ? "/en/contact" : locale === "es" ? "/es/contacto" : "/contato",
      locale: locale === "en" ? "en_US" : locale === "es" ? "es_ES" : "pt_BR",
    },
  };
}

// O rodapé lista os cursos publicados; a página é refeita no máximo uma vez por hora.
export const revalidate = 3600;

export default async function ContatoPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "contact" });

  return (
    <div>
      <section className="in-parte pg">
        <div className="in-caixa">
          <header className="pg-topo">
            <p className="in-selo">{t("badge")}</p>
            <h1>{t("title")}</h1>
            <p>{t("description")}</p>
          </header>

          <div className="ct-grade">
            <div className="ct-canais">
              <div className="pg-cartao">
                <h2>{t("whatsappLabel")}</h2>
                <p className="ct-dado">{WHATSAPP_NUMERO}</p>
                <p>{t("whatsappHint")}</p>
                <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="ab-botao ab-botao-cheio">
                  {t("whatsappButton")}
                </a>
              </div>
              <div className="pg-cartao">
                <h2>{t("emailLabel")}</h2>
                <p className="ct-dado">{EMAIL}</p>
                <p>{t("emailHint")}</p>
                <a href={`mailto:${EMAIL}`} className="ab-botao">{t("sendEmail")}</a>
              </div>
            </div>

            <div className="pg-cartao ct-lugar">
              <iframe
                src={MAPA_EMBED}
                title={t("mapTitle")}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
              <div>
                <div>
                  <h2>{t("locationLabel")}</h2>
                  <p className="ct-dado">{t("locationPlace")}</p>
                  <address>
                    <a href={MAPA_URL} target="_blank" rel="noopener noreferrer">
                      {t("addressLine1")}
                      <br />
                      {t("addressLine2")}
                      <br />
                      {t("addressLine3")}
                    </a>
                  </address>
                </div>
                <a href={MAPA_URL} target="_blank" rel="noopener noreferrer" className="ab-botao">
                  {t("directions")}
                </a>
              </div>
            </div>
          </div>

          <div className="ct-redes">
            <div>
              <h2>{t("socialLabel")}</h2>
              <p>{t("socialHint")}</p>
            </div>
            <ul>
              {redes.map((rede) => (
                <li key={rede.label}>
                  <a href={rede.href} target="_blank" rel="noopener noreferrer">
                    <b>{rede.label}</b> {rede.handle}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="in-convite">
        <div className="in-caixa">
          <div>
            <h2>{t("faqTitle")}</h2>
            <p>{t("faqPrompt")}</p>
          </div>
          <div className="ab-botoes">
            <Link href="/faq" className="ab-botao ab-botao-cheio">{t("faqLink")}</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
