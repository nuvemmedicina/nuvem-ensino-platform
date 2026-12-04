import type { Metadata } from "next";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import NextLink from "next/link";
import { Link } from "@/i18n/navigation";
import { LIVE_DICI, liveDiciEncerrada } from "@/lib/live-dici";
import { ofertaAtiva, rotuloDesconto } from "@/lib/ofertas";

/** Aula ao vivo do teste respiratório: fica no destaque até terminar. */
const RESPIRATORIO_AO_VIVO = {
  courseSlug: "testes-respiratorios-h2-ch4-h2s-teorico-pratico",
  dataLabel: "sábado, 12/12, das 8h às 13h",
  fim: new Date("2026-12-12T13:00:00-03:00"),
} as const;

// O destaque da live some sozinho depois do horário dela.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "NU.V.E.M Ensino | Links",
  description: "Cursos, livros e contato da NU.V.E.M Ensino.",
  robots: { index: false, follow: false },
  alternates: { canonical: "/links" },
};

function ArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 shrink-0">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

const buttonClass =
  "flex items-center justify-between gap-3 bg-white border border-[#E4E1D6] rounded-xl px-6 py-4 text-[#0E2B33] hover:border-[#0E2B33]/30 hover:shadow-sm transition-all";

function LinkButton({ href, label }: { href: string; label: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={buttonClass}>
      <span className="font-sans text-[15px] font-medium">{label}</span>
      <span className="text-[#8A8577]"><ArrowIcon /></span>
    </a>
  );
}

function InternalLinkButton({ href, label }: { href: "/livros" | "/sobre" | "/instrutores"; label: string }) {
  return (
    <Link href={href} className={buttonClass}>
      <span className="font-sans text-[15px] font-medium">{label}</span>
      <span className="text-[#8A8577]"><ArrowIcon /></span>
    </Link>
  );
}

function CourseLinkButton({ slug, label }: { slug: string; label: string }) {
  return (
    <Link href={{ pathname: "/cursos/[slug]", params: { slug } }} className={buttonClass}>
      <span className="font-sans text-[15px] font-medium">{label}</span>
      <span className="text-[#8A8577]"><ArrowIcon /></span>
    </Link>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="font-sans text-[11px] font-bold uppercase tracking-[0.2em] text-[#C9A84C] text-center mt-8 mb-3">
      {children}
    </p>
  );
}

export default async function LinksPage() {
  const dbCourses = await prisma.course.findMany({
    where: { status: "PUBLISHED" },
    select: { title: true, slug: true, category: true },
    orderBy: { createdAt: "desc" },
  });

  const cursosPresenciais = dbCourses
    .filter((c) => c.category === "HANDS_ON" || c.category === "HYBRID")
    .slice(0, 4);

  // Até o fim da aula ao vivo, o teste respiratório fica em destaque no topo;
  // depois, o DICI volta sozinho. Com a oferta, o selo mostra o desconto.
  const respiratorioNoAr = new Date() < RESPIRATORIO_AO_VIVO.fim;
  const slugDestaque = respiratorioNoAr ? RESPIRATORIO_AO_VIVO.courseSlug : LIVE_DICI.courseSlug;
  const cursoDestaque = dbCourses.find((c) => c.slug === slugDestaque);
  const destaqueRespiratorio = cursoDestaque?.slug === RESPIRATORIO_AO_VIVO.courseSlug;
  const oferta = cursoDestaque ? ofertaAtiva(cursoDestaque.slug) : null;

  const cursosOnline = dbCourses
    .filter((c) => c.category === "ONLINE" && c.slug !== cursoDestaque?.slug)
    .slice(0, 4);

  return (
    <div
      className="min-h-screen"
      style={{
        backgroundColor: "#F1F5F5",
        backgroundImage:
          "linear-gradient(rgba(14,43,51,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(14,43,51,0.05) 1px, transparent 1px)",
        backgroundSize: "32px 32px",
      }}
    >
      <div className="max-w-lg mx-auto px-6 py-14 flex flex-col items-center">
        <Image src="/icone-nuvem.png" alt="" width={56} height={56} className="w-12 h-12 object-contain mb-4" />
        <h1 className="font-serif text-2xl text-[#0E2B33] tracking-wide">NU.V.E.M Ensino</h1>
        <p className="font-sans text-sm text-[#5B6B6E] text-center mt-2 max-w-sm">
          Plataforma de formação médica com excelência em ensino clínico para profissionais de saúde
        </p>

        <Link
          href="/cursos"
          className="w-full mt-8 flex items-center justify-center gap-2 rounded-xl px-6 py-4 text-white font-sans text-[15px] font-semibold"
          style={{ background: "linear-gradient(135deg, #0E2B33 0%, #1A4A52 100%)" }}
        >
          Ver cursos
        </Link>

        {cursoDestaque && (
          <NextLink
            href={`/cursos/${cursoDestaque.slug}?utm_source=instagram&utm_medium=bio&utm_campaign=${destaqueRespiratorio ? "respiratorio-ao-vivo" : oferta ? "black-november" : "links"}`}
            className="w-full mt-3 flex items-center justify-between gap-3 rounded-xl border-2 border-[#C9A84C] bg-[#F5EDD4] px-6 py-5 text-[#0E2B33] shadow-sm hover:shadow-md transition-all"
          >
            <span className="flex flex-col">
              <span className="font-sans text-[11px] font-bold uppercase tracking-[0.18em] text-[#B8973A]">
                {oferta ? `Black November · ${rotuloDesconto(oferta)} até ${oferta.fimLabel}` : "Curso em destaque"}
              </span>
              <span className="font-sans text-[16px] font-semibold mt-1 leading-snug">{cursoDestaque.title}</span>
              <span className="font-sans text-[13px] text-[#5B6B6E] mt-1">
                {destaqueRespiratorio
                  ? `Com a Dra. Vera Ângelo · ao vivo, ${RESPIRATORIO_AO_VIVO.dataLabel}`
                  : "Com a Dra. Vera Ângelo · aulas gravadas, no seu ritmo"}
              </span>
            </span>
            <span className="text-[#B8973A]"><ArrowIcon /></span>
          </NextLink>
        )}

        {liveDiciEncerrada() ? (
          <a
            href={LIVE_DICI.gravacaoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full mt-3 flex items-center justify-between gap-3 rounded-xl border border-[#E4E1D6] bg-white px-6 py-4 text-[#0E2B33] hover:border-[#0E2B33]/30 hover:shadow-sm transition-all"
          >
            <span className="flex flex-col">
              <span className="font-sans text-[11px] font-bold uppercase tracking-[0.18em] text-[#C0392B]">
                ▶ Gravação no YouTube
              </span>
              <span className="font-sans text-[15px] font-semibold mt-0.5">
                Live: Probióticos na prática clínica, com a Dra. Vera Ângelo
              </span>
            </span>
            <span className="text-[#8A8577]"><ArrowIcon /></span>
          </a>
        ) : (
          <NextLink
            href="/live?utm_source=instagram&utm_medium=bio&utm_campaign=dici-live"
            className="w-full mt-3 flex items-center justify-between gap-3 rounded-xl border border-[#C9A84C] bg-[#F5EDD4] px-6 py-4 text-[#0E2B33] hover:shadow-sm transition-all"
          >
            <span className="flex flex-col">
              <span className="font-sans text-[11px] font-bold uppercase tracking-[0.18em] text-[#B8973A]">
                Live gratuita · {LIVE_DICI.dataCurta}
              </span>
              <span className="font-sans text-[15px] font-semibold mt-0.5">
                Probióticos na prática, com a Dra. Vera Ângelo
              </span>
            </span>
            <span className="text-[#B8973A]"><ArrowIcon /></span>
          </NextLink>
        )}

        {cursosPresenciais.length > 0 && (
          <>
            <SectionLabel>Cursos hands-on</SectionLabel>
            <div className="w-full flex flex-col gap-3">
              {cursosPresenciais.map((c) => (
                <CourseLinkButton key={c.slug} slug={c.slug} label={c.title} />
              ))}
            </div>
          </>
        )}

        {cursosOnline.length > 0 && (
          <>
            <SectionLabel>Cursos online</SectionLabel>
            <div className="w-full flex flex-col gap-3">
              {cursosOnline.map((c) => (
                <CourseLinkButton key={c.slug} slug={c.slug} label={c.title} />
              ))}
            </div>
          </>
        )}

        <SectionLabel>Livros</SectionLabel>
        <div className="w-full flex flex-col gap-3">
          <InternalLinkButton href="/livros" label="Livros da Dra. Vera Ângelo" />
        </div>

        <SectionLabel>Sobre</SectionLabel>
        <div className="w-full flex flex-col gap-3">
          <InternalLinkButton href="/sobre" label="Conheça a NU.V.E.M Ensino" />
          <InternalLinkButton href="/instrutores" label="Corpo docente" />
        </div>

        <SectionLabel>Fale com a gente</SectionLabel>
        <div className="w-full flex flex-col gap-3">
          <LinkButton href="https://wa.me/5531972291029" label="WhatsApp" />
          <LinkButton href="mailto:cursos@nuvemensino.com.br" label="E-mail" />
          <LinkButton href="https://instagram.com/nuvemensino" label="Instagram" />
        </div>

        <div className="mt-12 flex flex-col items-center gap-2 text-center">
          <p className="font-sans text-xs text-[#8A8577]">Belo Horizonte, MG</p>
          <Link href="/privacidade" className="font-sans text-xs text-[#8A8577] underline">
            Política de Privacidade
          </Link>
        </div>
      </div>
    </div>
  );
}
