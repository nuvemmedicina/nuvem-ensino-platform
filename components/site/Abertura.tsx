import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import VideoDaNuvem from "./VideoDaNuvem";

/**
 * Abertura da página inicial: o texto e o vídeo da nuvem em 3D. `apresentacao`
 * é a linha com o nome e o tema; aqui fica o único H1 da página.
 */
export default async function Abertura({ locale, apresentacao }: { locale: string; apresentacao: string }) {
  const t = await getTranslations({ locale, namespace: "home" });
  const [marca, ...resto] = apresentacao.split(":");

  return (
    <section className="ab">
      <div className="ab-palco">
        <div className="ab-conjunto">
          <div className="ab-texto">
            <h1>
              <span className="ab-apresentacao">
                <b>{marca}: </b>
                <span>{resto.join(":").trim()}</span>
              </span>{" "}
              <span className="ab-titulo">
                {t("heroCarousel.slide2.title")} <em>{t("heroCarousel.slide2.titleHighlight")}</em>{" "}
                {t("heroCarousel.slide2.titleSuffix")}
              </span>
            </h1>
            <p className="ab-apoio">{t("hero.description")}</p>
            <div className="ab-botoes">
              <Link href="/cursos" className="ab-botao ab-botao-cheio">{t("hero.cta")}</Link>
              <Link href="/instrutores" className="ab-botao">{t("heroCarousel.slide2.cta")}</Link>
            </div>
          </div>
          <div className="ab-desenho">
            <div className="ab-quadro">
              <VideoDaNuvem pausar={t("opening.pause")} continuar={t("opening.resume")} />
            </div>
            <p className="ab-frase">
              <span>{t("opening.cloud1")}</span> <span>{t("opening.cloud2")}</span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
