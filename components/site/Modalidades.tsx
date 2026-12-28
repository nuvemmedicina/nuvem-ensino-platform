import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import Ligacao from "./Ligacao";
import { NUVEM, SETA_DESCE, SETA_SOBE } from "./tracado-nuvem";

/** Os fios nascem na base do ícone e correm até as bordas. */
const FIO_ONLINE = "M223.6 470V530Q223.6 590 163.6 590H-3600";
const FIO_PRATICA = "M272.8 470V530Q272.8 590 332.8 590H4100";

/**
 * Online e presencial, ligados por dois fios ao ícone da marca, que fica
 * entre os dois.
 */
export default async function Modalidades({ locale }: { locale: string }) {
  const [t, tp] = await Promise.all([
    getTranslations({ locale, namespace: "home" }),
    getTranslations({ locale, namespace: "coursePage" }),
  ]);
  const formas = [
    { nome: tp("category.ONLINE"), texto: t("modalities.onlineDescription"), categoria: "online" },
    { nome: tp("category.HANDS_ON"), texto: t("modalities.handsOnDescription"), categoria: "hands-on" },
  ];

  return (
    <section className="in-parte in-formas">
      <div className="in-caixa">
        <h2>{t("modalities.title")}</h2>
        <Ligacao>
          {formas.map((f) => (
            <div key={f.categoria}>
              <h3>{f.nome}</h3>
              <p>{f.texto}</p>
              <Link
                href={{ pathname: "/cursos", query: { categoria: f.categoria } }}
                className="in-link"
                aria-label={`${t("modalities.explore")}: ${f.nome}`}
              >
                {t("modalities.explore")}
              </Link>
            </div>
          ))}
          {/* O ícone redondo da marca. Os fios ficam por trás e encostam na borda dele */}
          <svg viewBox="-73 -143 635 738" aria-hidden="true">
            <path className="in-fio" pathLength={1} d={FIO_ONLINE} />
            <path className="in-fio" pathLength={1} d={FIO_PRATICA} />
            <path className="in-ponto" pathLength={1} d={FIO_ONLINE} />
            <path className="in-ponto in-ponto-volta" pathLength={1} d={FIO_PRATICA} />
            <circle className="in-onda" cx="244.3" cy="174.5" r="316.5" />
            <g className="in-selo-nuvem">
              <circle cx="244.3" cy="174.5" r="316.5" />
              <path className="in-icone" pathLength={1} d={NUVEM} />
              <path className="in-icone in-seta" pathLength={1} d={SETA_DESCE} />
              <path className="in-icone in-seta" pathLength={1} d={SETA_SOBE} />
            </g>
          </svg>
        </Ligacao>
      </div>
    </section>
  );
}
