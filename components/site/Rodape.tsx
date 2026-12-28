import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { CursoDoMenu } from "@/lib/cursosDoMenu";
import { MAPA_URL } from "@/lib/mapa";

/**
 * Rodapé das páginas públicas. As telas de compra continuam com
 * components/Footer.tsx: dado legal que mudar aqui vem de messages/*.json
 * (footer.*) e vale para os dois.
 */
const REDES = [
  {
    nome: "Instagram",
    href: "https://instagram.com/nuvemensino",
    icone: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
        <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="0.5" fill="currentColor" strokeWidth={0} />
      </svg>
    ),
  },
  {
    nome: "Facebook",
    href: "https://facebook.com/nuvemensino",
    icone: (
      <svg viewBox="0 0 24 24" fill="currentColor">
        <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
      </svg>
    ),
  },
  {
    nome: "YouTube",
    href: "https://youtube.com/@nuvemensino",
    icone: (
      <svg viewBox="0 0 24 24" fill="currentColor">
        <path d="M22.54 6.42a2.78 2.78 0 0 0-1.95-1.96C18.88 4 12 4 12 4s-6.88 0-8.59.46A2.78 2.78 0 0 0 1.46 6.42 29 29 0 0 0 1 12a29 29 0 0 0 .46 5.58 2.78 2.78 0 0 0 1.95 1.96C5.12 20 12 20 12 20s6.88 0 8.59-.46a2.78 2.78 0 0 0 1.96-1.96A29 29 0 0 0 23 12a29 29 0 0 0-.46-5.58zM9.75 15.02V8.98L15.5 12l-5.75 3.02z" />
      </svg>
    ),
  },
  {
    nome: "WhatsApp",
    href: "https://wa.me/5531972291029",
    icone: (
      <svg viewBox="0 0 24 24" fill="currentColor">
        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
      </svg>
    ),
  },
];

/** Número de registro não se separa da sigla no fim da linha, nem a linha começa por um ponto. */
const junto = (texto: string) => texto.replace(/(CNPJ|CRM-MG|RQE|CFM n[°º]) /g, "$1\u00a0").replace(/ · /g, "\u00a0· ");

export default async function Rodape({ locale, cursos }: { locale: string; cursos: CursoDoMenu[] }) {
  const t = await getTranslations({ locale, namespace: "footer" });
  const mapa = (await getTranslations({ locale, namespace: "contact" }))("directions");
  const grupos = [
    { nome: t("categories.handsOn"), lista: cursos.filter((c) => !c.online) },
    { nome: t("categories.online"), lista: cursos.filter((c) => c.online) },
  ].filter((g) => g.lista.length > 0);

  return (
    <footer className="rp">
      <div className="rp-caixa">
        <div className="rp-colunas">
          <div className="rp-marca">
            <Link href="/">
              <Image src="/nuvem-ensino-branca.png" alt="NU.V.E.M Ensino" width={104} height={84} />
            </Link>
            <p>{t("description")}</p>
            <p>
              <a href="mailto:cursos@nuvemensino.com.br">cursos@nuvemensino.com.br</a>
              <a href="tel:+5531972291029">(31) 97229-1029</a>
              <a href={MAPA_URL} target="_blank" rel="noopener noreferrer" aria-label={`Belo Horizonte, MG: ${mapa}`}>Belo Horizonte, MG</a>
            </p>
            <ul className="rp-redes">
              {REDES.map((r) => (
                <li key={r.nome}>
                  <a href={r.href} target="_blank" rel="noopener noreferrer" aria-label={r.nome}>{r.icone}</a>
                </li>
              ))}
            </ul>
            <div className="rp-iso">
              <Image src="/selo-iso-9001-azul.png" alt="" width={60} height={60} />
              <p>
                {t("iso.title")}
                <span>{t("iso.subtitle")}</span>
              </p>
            </div>
          </div>

          <div className="rp-cursos">
            <h2>{t("columns.courses")}</h2>
            {grupos.map((g) => (
              <div key={g.nome}>
                <h3>{g.nome}</h3>
                <ul>
                  {g.lista.map((c) => (
                    <li key={c.slug}>
                      <Link href={{ pathname: "/cursos/[slug]", params: { slug: c.slug } }}>{c.titulo}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div>
            <h2>{t("columns.platform")}</h2>
            <ul>
              <li><Link href="/sobre">{t("links.about")}</Link></li>
              <li><Link href="/instrutores">{t("links.instructors")}</Link></li>
              <li><a href="https://nuvemmedicina.com.br/blog/" target="_blank" rel="noopener noreferrer">{t("links.blog")}</a></li>
              <li><Link href="/faq">{t("links.faq")}</Link></li>
              <li><Link href="/contato">{t("links.contact")}</Link></li>
            </ul>
          </div>

          <div>
            <h2>{t("columns.institutional")}</h2>
            <ul>
              <li><a href="https://nuvemmedicina.com.br/" target="_blank" rel="noopener noreferrer">{t("links.nuvemMedicina")}</a></li>
              <li><a href="https://g.page/r/CQQmzgdp8IZoEAE/review" target="_blank" rel="noopener noreferrer">{t("links.reviewGoogle")}</a></li>
              <li><Link href="/privacidade">{t("links.privacy")}</Link></li>
              <li><Link href="/termos">{t("links.terms")}</Link></li>
            </ul>
          </div>
        </div>

        <div className="rp-legal">
          <p>
            <span>{junto(t("legal.copyright", { year: new Date().getFullYear() }))}</span>
            <span>{junto(t("legal.crm"))}</span>
            <span>{junto(t("legal.director"))}</span>
          </p>
          <p>{junto(t("legal.disclaimer"))}</p>
          <a href="https://www.anawebdesign.com.br/" target="_blank" rel="noopener noreferrer" aria-label={`${t("legal.builtBy")} Ana Webdesign`}>
            {t("legal.builtBy")}
            <Image src="/logo-awd-white.svg" alt="" width={72} height={23} />
          </a>
        </div>
      </div>
    </footer>
  );
}
