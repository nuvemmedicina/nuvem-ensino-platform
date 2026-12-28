import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Calendar, Check, ChevronRight, Clock, ExternalLink, MapPin, Users } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { localizedCourse, traduzirModulos } from "@/lib/i18n-content";
import { perguntasDoCurso } from "@/lib/faq-do-curso";
import { reais } from "@/components/site/CartaoCurso";
import { ofertaAtiva, precoComOferta, rotuloDesconto } from "@/lib/ofertas";
import ShareButton from "./ShareButton";
import AulaMatriculados from "./AulaMatriculados";

import { APP_URL } from "@/lib/appUrl";
import { ORG_ID, breadcrumbJsonLd, jsonLdGraph, personId } from "@/lib/seo";
import { moduleColor } from "@/lib/moduleColors";
import { mostraNumeroDeVagas } from "@/lib/vagasExibicao";
import { IMAGEM_PREVIA_POR_CURSO } from "@/lib/imagemPrevia";
type Props = {
  params: Promise<{ slug: string; locale: string }>;
};

// Página guardada em cache e refeita no máximo a cada 5 minutos (preço,
// oferta e vagas). Ela era montada a cada visita só para saber se quem visita
// é aluno; isso agora fica em AulaMatriculados, que pergunta ao servidor
// apenas quando o curso tem aula exclusiva.
export const revalidate = 300;

export async function generateStaticParams() {
  const courses = await prisma.course.findMany({
    where: { status: "PUBLISHED" },
    select: { slug: true },
  });
  return courses.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, locale } = await params;
  const course = await prisma.course.findFirst({
    where: { slug, status: "PUBLISHED" },
    include: { instructor: { include: { user: true } } },
  });
  if (!course) return {};

  const lc = localizedCourse(course, locale);
  const noIdioma = (pt: string | null, es: string | null, en: string | null) =>
    (locale === "es" ? es : locale === "en" ? en : null) || pt;
  // O layout já acrescenta " | NU.V.E.M Ensino"; tira o sufixo se vier no campo
  const metaTitle = noIdioma(course.metaTitle, course.metaTitleEs, course.metaTitleEn)?.replace(/(\s*\|\s*(NU\.V\.E\.M|NUVEM)\s+ENSINO)+\s*$/i, "") || null;
  const description =
    noIdioma(course.metaDesc, course.metaDescEs, course.metaDescEn) ??
    lc.shortDesc ??
    `Curso ${lc.title}: ${course.hours}h de formação teórico-prática. NU.V.E.M Ensino, certificação ISO 9001.`;

  // Capa recomprimida em JPG 1200×630 (app/api/og/curso): o WhatsApp não mostra
  // imagem pesada, e as capas originais passam de 1 MB.
  const versaoCapa = course.thumbnailUrl?.split("/").pop()?.split(".")[0];
  const fotoPropria = IMAGEM_PREVIA_POR_CURSO[slug];
  const ogImage = fotoPropria
    ? { url: fotoPropria, width: 1200, height: 630, alt: lc.title, type: "image/jpeg" }
    : course.thumbnailUrl
    ? { url: `/api/og/curso/${slug}?v=${versaoCapa}`, width: 1200, height: 630, alt: lc.title, type: "image/jpeg" }
    : { url: `/cursos/${slug}/opengraph-image`, width: 1200, height: 630, alt: lc.title };

  const canonicalPt = `/cursos/${slug}`;
  const canonicalEn = `/en/courses/${slug}`;
  const canonicalEs = `/es/cursos/${slug}`;
  const canonical = locale === "en" ? canonicalEn : locale === "es" ? canonicalEs : canonicalPt;

  return {
    title: metaTitle ?? lc.title,
    description,
    alternates: {
      canonical,
      languages: {
        pt: canonicalPt,
        en: canonicalEn,
        es: canonicalEs,
        "x-default": canonicalPt,
      },
    },
    openGraph: {
      type: "website",
      siteName: "NU.V.E.M Ensino",
      title: lc.title,
      description,
      url: canonical,
      images: [ogImage],
      locale: locale === "en" ? "en_US" : locale === "es" ? "es_ES" : "pt_BR",
    },
    twitter: {
      card: "summary_large_image",
      title: lc.title,
      description,
      images: [ogImage.url],
    },
  };
}

export default async function CoursePage({ params }: Props) {
  const { slug, locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "coursePage" });
  const tNav = await getTranslations({ locale, namespace: "nav" });
  const tHome = await getTranslations({ locale, namespace: "home" });
  const tCursos = await getTranslations({ locale, namespace: "courses" });
  const tFaq = await getTranslations({ locale, namespace: "faq" });

  const courseRaw = await prisma.course.findFirst({
    where: { slug, status: "PUBLISHED" },
    include: {
      instructor: { include: { user: true } },
      tags: { include: { tag: true } },
      modules: {
        orderBy: { order: "asc" },
        include: {
          topics: {
            orderBy: { order: "asc" },
            include: {
              lessons: {
                orderBy: { order: "asc" },
                include: {
                  instructors: {
                    include: { instructor: { include: { user: true } } },
                    orderBy: { order: "asc" },
                  },
                },
              },
            },
          },
          instructors: {
            include: { instructor: { include: { user: true } } },
            orderBy: { order: "asc" },
          },
        },
      },
    },
  });

  if (!courseRaw) notFound();
  // Módulos, temas e aulas no idioma da página (vazio = português)
  const course = { ...courseRaw, modules: traduzirModulos(courseRaw.modules, locale) };

  const lc = localizedCourse(course, locale);
  const splitLines = (s: string | null | undefined) =>
    s ? s.split("\n").map((l) => l.trim()).filter(Boolean) : null;

  // Blocos no idioma da página; vazio = português
  const noIdioma = (pt: string | null, es: string | null, en: string | null) =>
    (locale === "es" ? es : locale === "en" ? en : null) || pt;
  const content = {
    startDate:      noIdioma(course.startDateLabel, course.startDateLabelEs, course.startDateLabelEn) ?? null,
    objectives:     splitLines(noIdioma(course.objectives, course.objectivesEs, course.objectivesEn))             ?? null,
    targetAudience: splitLines(noIdioma(course.targetAudience, course.targetAudienceEs, course.targetAudienceEn)) ?? null,
    includes:       splitLines(noIdioma(course.includes, course.includesEs, course.includesEn))                   ?? null,
  };

  const urlCurso = `${APP_URL}${locale === "en" ? `/en/courses/${course.slug}` : locale === "es" ? `/es/cursos/${course.slug}` : `/cursos/${course.slug}`}`;
  const modoCurso = course.category === "ONLINE" ? "Online" : course.category === "HYBRID" ? "Blended" : "Onsite";
  const instrutorLd = {
    "@type": "Person",
    "@id": personId(course.instructor.slug),
    name: course.instructor.user.name ?? "",
  };
  const courseJsonLd = {
    "@type": "Course",
    "@id": `${urlCurso}#course`,
    name: lc.title,
    description: lc.description,
    url: urlCurso,
    image: course.thumbnailUrl ?? `${APP_URL}/opengraph-image`,
    inLanguage: "pt-BR",
    provider: { "@id": ORG_ID, "@type": "EducationalOrganization", name: "NU.V.E.M Ensino", url: APP_URL },
    instructor: instrutorLd,
    ...(course.hours ? { timeRequired: `PT${course.hours}H` } : {}),
    hasCourseInstance: {
      "@type": "CourseInstance",
      courseMode: modoCurso,
      ...(course.hours ? { courseWorkload: `PT${course.hours}H` } : {}),
      ...(course.location && modoCurso !== "Online" ? { location: { "@type": "Place", name: course.location } } : {}),
      instructor: instrutorLd,
    },
    offers: {
      "@type": "Offer",
      category: "Paid",
      price: Number(course.price).toFixed(2),
      priceCurrency: "BRL",
      availability: "https://schema.org/InStock",
      url: `${APP_URL}/checkout/${course.slug}`,
    },
  };
  const courseBreadcrumb = breadcrumbJsonLd(locale, [
    { name: tNav("courses"), path: locale === "en" ? "/en/courses" : locale === "es" ? "/es/cursos" : "/cursos" },
    { name: lc.title, path: urlCurso.replace(APP_URL, "") },
  ]);
  const availableSeats =
    course.totalSeats !== null
      ? course.totalSeats - (course.reservedSeats ?? 0)
      : null;
  const primaryTag = course.tags[0]?.tag.name;

  const fullPrice = Number(course.price);

  // Os textos da oferta são só em português; nas versões EN/ES a página segue como sempre.
  const oferta = locale === "pt" && !course.externalCheckoutUrl ? ofertaAtiva(course.slug) : null;
  const precoOferta = oferta ? precoComOferta(fullPrice, oferta) : fullPrice;
  const checkoutHref = {
    pathname: "/checkout/[slug]" as const,
    params: { slug: course.slug },
    ...(oferta ? { query: { cupom: oferta.cupom } } : {}),
  };

  const preco = precoOferta === 0 ? tHome("featured.free") : reais(precoOferta);
  const horas = tCursos("card.training", { hours: course.hours });
  const vagas =
    availableSeats === null
      ? null
      : availableSeats <= 0
      ? t("soldOut")
      : !mostraNumeroDeVagas(course.slug)
      ? t("limitedSeats")
      : availableSeats === 1
      ? t("availableSeats", { count: availableSeats })
      : t("availableSeatsPlural", { count: availableSeats });

  const professores = [
    {
      nome: course.instructor.user.name ?? "",
      foto: course.instructor.photoUrl,
      cargo: course.instructor.title,
      registro: [course.instructor.crm, course.instructor.rqe].flatMap((r) => r?.split(" · ") ?? []).map((r) => r.trim()),
      bio: course.instructor.bio,
      linkedin: course.instructor.linkedin,
      instagram: course.instructor.instagram,
    },
    ...(course.coInstructorName
      ? [{
          nome: course.coInstructorName,
          foto: course.coInstructorPhotoUrl,
          cargo: course.coInstructorCredential,
          registro: [] as string[],
          bio: course.coInstructorBio,
          linkedin: null,
          instagram: course.coInstructorInstagram,
        }]
      : []),
  ];
  // Biografias e perguntas só existem em português no banco
  const soEmPortugues = locale === "pt" ? undefined : "pt-BR";

  const botaoDeCompra = course.externalCheckoutUrl ? (
    <a href={course.externalCheckoutUrl} target="_blank" rel="noopener noreferrer" className="ab-botao ab-botao-cheio">
      {t("buyPartner")}
      <ExternalLink aria-hidden="true" />
    </a>
  ) : (
    <Link href={checkoutHref} className="ab-botao ab-botao-cheio">
      {oferta ? `Matricular-se com ${rotuloDesconto(oferta)}` : t("checkoutButton")}
    </Link>
  );

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdGraph(courseJsonLd, courseBreadcrumb) }}
      />

      <section className="in-parte cp">
        <div className="in-caixa">
          <div className="cp-trilha">
            <nav aria-label={t("breadcrumb")}>
              <Link href="/">{tNav("home")}</Link>
              <ChevronRight aria-hidden="true" />
              <Link href="/cursos">{tNav("courses")}</Link>
            </nav>
            <ShareButton title={lc.title} url={urlCurso} />
          </div>

          <div className="cp-grade">
            <header className="cp-topo">
              <p className="in-tipo">
                <b>{t(`category.${course.category}`)}</b> {primaryTag && <span>{primaryTag}</span>}
              </p>
              <h1>{lc.title}</h1>
              <ul className="cp-fatos">
                <li><Clock aria-hidden="true" />{horas}</li>
                {content.startDate && <li><Calendar aria-hidden="true" />{content.startDate}</li>}
                {course.location && <li><MapPin aria-hidden="true" />{course.location}</li>}
              </ul>
            </header>

            {/* Acompanha a leitura no computador; no celular vem logo depois do título */}
            <aside className="cp-compra">
              {course.thumbnailUrl && (
                <div className="in-capa">
                  <Image src={course.thumbnailUrl} alt="" fill preload sizes="(min-width: 1000px) 364px, 100vw" />
                </div>
              )}
              <div className="cp-compra-texto">
                {oferta && (
                  <p className="in-oferta">
                    {rotuloDesconto(oferta)} até {oferta.fimLabel} <s>{reais(fullPrice)}</s>
                  </p>
                )}
                <p className="cp-preco">{preco}</p>
                {oferta && (
                  <p className="cp-parcelas">
                    ou {oferta.parcelas}x de {reais(precoOferta / oferta.parcelas)} sem juros
                  </p>
                )}
                <p>{t(course.category === "ONLINE" ? "priceOnline" : "priceInPerson")}</p>
                {vagas && <p className="cp-vagas"><Users aria-hidden="true" />{vagas}</p>}
                {botaoDeCompra}
                {course.externalCheckoutUrl && <p className="cp-parceiro">{t("partnerNotice")}</p>}
                <a href="https://wa.me/5531972291029" target="_blank" rel="noopener noreferrer" className="ab-botao">
                  {t("askWhatsapp")}
                </a>
              </div>
            </aside>

            <div className="cp-corpo">
              <p className="cp-descricao">{lc.description}</p>

              {oferta?.aviso && (
                <p className="cp-aviso">
                  <b>{oferta.aviso.titulo}</b> {oferta.aviso.texto}
                </p>
              )}

              {content.objectives && (
                <section>
                  <h2>{t("objectives")}</h2>
                  <Lista itens={content.objectives} />
                </section>
              )}

              {course.modules.length > 0 && (
                <section>
                  <h2>{t("curriculum")}</h2>
                  <div className="cp-modulos">
                    {course.modules.map((mod, i) => (
                      <details key={mod.id} open={i === 0} style={{ "--modulo": moduleColor(i).accent } as CSSProperties}>
                        <summary>
                          <span>{mod.title}</span>
                          <ChevronRight aria-hidden="true" />
                        </summary>
                        <div className="cp-temas">
                          {mod.topics.map((topic) => {
                            const quem = topic.lessons.map((l) => l.instructors.map((li) => li.instructor.user.name).filter(Boolean).join(" · "));
                            // Um professor só no tema inteiro: o nome aparece uma vez, junto do título
                            const mesmo = quem.every((q) => q === quem[0]) ? quem[0] : null;
                            return (
                              <div key={topic.id}>
                                <h3>{topic.title}</h3>
                                {mesmo && <p className="cp-quem">{mesmo}</p>}
                                <ul>
                                  {topic.lessons.map((lesson, n) => (
                                    <li key={lesson.id}>
                                      {lesson.title}
                                      {!mesmo && quem[n] && <span className="cp-quem">{quem[n]}</span>}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            );
                          })}
                        </div>
                      </details>
                    ))}
                  </div>
                </section>
              )}

              {content.targetAudience && (
                <section>
                  <h2>{t("targetAudience")}</h2>
                  <Lista itens={content.targetAudience} />
                </section>
              )}

              {content.includes && (
                <section>
                  <h2>{t("includes")}</h2>
                  <Lista itens={content.includes} />
                </section>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ── Aula (YouTube): só para matriculados ── */}
      {course.previewUrl && <AulaMatriculados slug={course.slug} titulo={lc.title} />}

      <section className="in-parte cp-professores">
        <div className="in-caixa">
          <ul>
            {professores.map((p) => (
              <li key={p.nome}>
                <div className="in-foto">
                  {p.foto && <Image src={p.foto} alt={p.nome} fill sizes="(min-width: 640px) 260px, 130px" />}
                </div>
                <div>
                  <p className="in-selo">{t("instructor")}</p>
                  <h2>{p.nome}</h2>
                  {p.cargo && <p>{p.cargo}</p>}
                  {p.registro.length > 0 && <p className="in-registro">{p.registro.map((r) => <span key={r}>{r}</span>)}</p>}
                </div>
                {p.bio && <p className="cp-bio" lang={soEmPortugues}>{p.bio}</p>}
                {(p.linkedin || p.instagram) && (
                  <p className="cp-redes">
                    {p.linkedin && <a href={p.linkedin} target="_blank" rel="noopener noreferrer" className="in-link">LinkedIn</a>}
                    {p.instagram && <a href={p.instagram} target="_blank" rel="noopener noreferrer" className="in-link">Instagram</a>}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── Selos: apenas cursos com certificação FACOP/MEC ── */}
      {course.showCertificationSeals && (
        <section className="in-parte cp-selos" lang={soEmPortugues}>
          <div className="in-caixa">
            <h2>Qualidade e Reconhecimento</h2>
            <ul>
              <li>
                <Image src="/selo-mec-nuvem.svg" alt="" width={104} height={104} unoptimized />
                <div>
                  <h3>Reconhecido pelo MEC</h3>
                  <p>
                    Os cursos da NU.V.E.M Ensino são oferecidos em parceria com a <strong>Faculdade FACOP</strong>, reconhecida pelo Ministério da Educação (MEC) para oferta de cursos presenciais e EAD, garantindo qualidade acadêmica e certificação válida em todo o território nacional.
                  </p>
                </div>
              </li>
              <li>
                <Image src="/selo-iso.svg" alt="" width={104} height={104} />
                <div>
                  <h3>Certificação ISO 9001</h3>
                  <p>
                    Possuímos certificação internacional de qualidade ISO 9001, que atesta a excelência em nossos processos de gestão, metodologias de ensino e entrega de conteúdo.
                  </p>
                </div>
              </li>
            </ul>
          </div>
        </section>
      )}

      <section className="in-parte cp-perguntas">
        <div className="in-caixa">
          <div className="cp-perguntas-lado">
            <h2>{tFaq("title")}</h2>
            <p>{tFaq("stillHaveQuestions")}</p>
            <a href="https://wa.me/5531972291029" target="_blank" rel="noopener noreferrer" className="in-link">
              {t("askWhatsapp")}
            </a>
          </div>
          <div className="cp-respostas" lang={soEmPortugues}>
            {perguntasDoCurso(course).map(({ q, a }) => (
              <details key={q}>
                <summary>
                  <span>{q}</span>
                  <ChevronRight aria-hidden="true" />
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="in-convite cp-convite">
        <div className="in-caixa">
          <div>
            <h2>{lc.title}</h2>
            <p>
              <b>{preco}</b> · {horas}
            </p>
          </div>
          <div className="ab-botoes">{botaoDeCompra}</div>
        </div>
      </section>
    </div>
  );
}

function Lista({ itens }: { itens: string[] }) {
  return (
    <ul className="cp-lista">
      {itens.map((item) => (
        <li key={item}>
          <Check aria-hidden="true" />
          {item}
        </li>
      ))}
    </ul>
  );
}
