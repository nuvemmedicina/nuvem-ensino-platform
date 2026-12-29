import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import VideoDaNuvem from "@/components/site/VideoDaNuvem";
import "@/components/site/nuvem.css";
import "@/components/site/acesso.css";

/**
 * Moldura das páginas de acesso (entrar, criar conta e senha): a nuvem da
 * página inicial de um lado e o formulário em um cartão de vidro do outro.
 * No celular fica só o formulário.
 */
export default async function AuthLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "home.opening" });

  return (
    <div className="ac">
      <header className="ac-topo">
        <Link href="/" className="ac-logo">
          <Image src="/logo.png" alt="NU.V.E.M Ensino" width={120} height={94} priority />
        </Link>
      </header>

      <main className="ac-conjunto">
        <div className="ac-desenho">
          <div className="ab-quadro">
            <VideoDaNuvem pausar={t("pause")} continuar={t("resume")} soNoComputador />
          </div>
          <p className="ac-frase">
            <span>{t("cloud1")}</span> <span>{t("cloud2")}</span>
          </p>
        </div>
        <div className="ac-cartao">{children}</div>
      </main>

      <footer className="ac-pe">
        <span>© 2026 NU.V.E.M Ensino</span> · <span>CNPJ 42.679.051/0001-31</span>
      </footer>
    </div>
  );
}
