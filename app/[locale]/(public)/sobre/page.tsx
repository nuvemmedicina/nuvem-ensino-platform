import type { Metadata } from "next";
import Image from "next/image";
import { Award, BookOpen, MapPin, Users } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { prisma } from "@/lib/prisma";
import Convite from "@/components/site/Convite";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "about.meta" });
  return {
    title: t("title"),
    description: t("description"),
    alternates: {
      canonical: locale === "en" ? "/en/about" : locale === "es" ? "/es/sobre" : "/sobre",
      languages: {
        pt: "/sobre",
        en: "/en/about",
        es: "/es/sobre",
        "x-default": "/sobre",
      },
    },
    openGraph: {
      title: t("title"),
      description: t("description"),
      url: locale === "en" ? "/en/about" : locale === "es" ? "/es/sobre" : "/sobre",
      locale: locale === "en" ? "en_US" : locale === "es" ? "es_ES" : "pt_BR",
    },
  };
}

// Fotos estáticas como fallback enquanto o upload não é feito
const staticPhotos: Record<string, string> = {
  "dra-vera-angelo": "/instructors/dra-vera.jpg",
  "dra-eliane-basques": "/instructors/dra-eliane.jpg",
  "dr-wanderley-bertoni": "/instructors/wanderley-bertoni.jpg",
  "dr-felipe-nelson": "/instructors/felipe-nelson.jpg",
  "dra-anna-karoline": "/instructors/anna-karoline.jpg",
};

// Lê os professores do banco; a página é refeita no máximo uma vez por hora.
export const revalidate = 3600;

export default async function SobrePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "about" });
  const tHome = await getTranslations({ locale, namespace: "home" });

  // Instrutores do banco — com fallback de foto estática
  const dbInstructors = await prisma.instructor.findMany({
    include: { user: { select: { name: true, image: true } } },
    orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
  });

  const fotoDe = (inst: (typeof dbInstructors)[number]) =>
    inst.photoUrl ?? inst.user.image ?? staticPhotos[inst.slug] ?? null;
  const fundadoras = ["dra-vera-angelo", "dra-eliane-basques"].flatMap((slug) => dbInstructors.filter((i) => i.slug === slug));

  const numeros = [
    { valor: "+2.000",            label: t("numbers.googleReviews") },
    { valor: "Centenas",          label: t("numbers.professionals") },
    { valor: "6",                 label: t("numbers.specialties") },
    { valor: "ISO 9001",          label: t("numbers.certification") },
    { valor: "Brasil e exterior", label: t("numbers.students") },
  ];

  const diferenciais = [
    { icon: Award,    title: t("differentials.iso.title"),         desc: t("differentials.iso.desc") },
    { icon: BookOpen, title: t("differentials.realCases.title"),   desc: t("differentials.realCases.desc") },
    { icon: Users,    title: t("differentials.specialists.title"), desc: t("differentials.specialists.desc") },
    { icon: MapPin,   title: t("differentials.location.title"),    desc: t("differentials.location.desc") },
  ];

  return (
    <div>
      <section className="in-parte pg">
        <div className="in-caixa sb-abre">
          <header className="pg-topo">
            <p className="in-selo">{t("hero.badge")}</p>
            <h1>{t("hero.title")}</h1>
            <p>{t("hero.description")}</p>
          </header>
          <ul className="sb-fundadoras">
            {fundadoras.map((inst) => {
              const foto = fotoDe(inst);
              return (
                <li key={inst.id}>
                  <div className="in-foto">
                    {foto && <Image src={foto} alt="" fill preload sizes="(min-width: 1000px) 270px, 50vw" />}
                  </div>
                  <b>{inst.user.name}</b>
                  {inst.title && <span>{inst.title}</span>}
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section className="in-parte sb-origem">
        <div className="in-caixa">
          <div>
            <p className="in-selo">{t("founders.badge")}</p>
            <h2>{t("founders.title")}</h2>
            <p>{t("founders.p1")}</p>
            <p>{t("founders.p2")}</p>
            <p>{t("founders.p3")}</p>
            <p>{t("founders.p4")}</p>
          </div>
          <div className="sb-iso">
            <div>
              <Image src="/selo-iso-9001-azul.png" alt="" width={72} height={72} />
              <div>
                <p className="in-selo">{t("iso.badge")}</p>
                <h3>{t("iso.title")}</h3>
              </div>
            </div>
            <p>{t("iso.text")}</p>
            <p><b>{t("iso.quote")}</b></p>
            <a href="https://nuvemmedicina.com.br/gestao-da-qualidade-iso-9001/" target="_blank" rel="noopener noreferrer" className="in-link">
              {t("iso.link")}
            </a>
          </div>
        </div>
      </section>

      <section className="in-parte sb-numeros">
        <div className="in-caixa">
          <h2>{t("numbers.title")}</h2>
          <dl>
            {numeros.map(({ valor, label }) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{valor}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="in-parte sb-nome">
        <div className="in-caixa">
          <div>
            <p className="in-selo">{t("meaning.badge")}</p>
            <h2>{t("meaning.title")}</h2>
            <p>{t("meaning.p1")}</p>
            <p>{t("meaning.p2")}</p>
          </div>
          <blockquote>
            <p>&ldquo;{t("meaning.quote")}&rdquo;</p>
            <footer>{t("meaning.quoteAuthor")}</footer>
          </blockquote>
        </div>
      </section>

      <section className="in-parte sb-porque">
        <div className="in-caixa">
          <h2>{t("differentials.title")}</h2>
          <ul>
            {diferenciais.map(({ icon: Icon, title, desc }) => (
              <li key={title}>
                <Icon aria-hidden="true" />
                <h3>{title}</h3>
                <p>{desc}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {dbInstructors.length > 0 && (
        <section className="in-parte in-professores sb-docentes">
          <div className="in-caixa">
            <div className="in-cabeca">
              <h2>{t("faculty.title")}</h2>
              <Link href="/instrutores" className="in-link">{tHome("instructors.viewProfiles")}</Link>
            </div>
            <ul>
              {dbInstructors.map((inst) => {
                const foto = fotoDe(inst);
                const registro = [inst.crm, inst.rqe].flatMap((r) => r?.split(" · ") ?? []).map((r) => r.trim());
                return (
                  <li key={inst.id}>
                    <div className="in-foto">
                      {foto && <Image src={foto} alt="" fill sizes="118px" />}
                    </div>
                    <div>
                      <h3>{inst.user.name}</h3>
                      {inst.title && <p>{inst.title}</p>}
                      {registro.length > 0 && <p className="in-registro">{registro.map((r) => <span key={r}>{r}</span>)}</p>}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      )}

      <Convite titulo={t("cta.title")} texto={t("cta.description")} botao={t("cta.button")} />
    </div>
  );
}
