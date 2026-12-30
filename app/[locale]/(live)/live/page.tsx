import Image from "next/image";
import type { Metadata } from "next";
import Link from "next/link";
import LiveRegistrationForm from "./LiveRegistrationForm";
import { LIVE_DICI, liveDiciEncerrada } from "@/lib/live-dici";
import { ofertaAtiva } from "@/lib/ofertas";

// Depois do horário da live a página troca o formulário pelo link do curso.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Live: Probióticos na prática clínica, com a Dra. Vera Ângelo",
  description:
    "Na live, a Dra. Vera Ângelo mostra quando o probiótico tem evidência, por que a cepa importa e como indicar nos distúrbios intestinais.",
  alternates: { canonical: "/live" },
  openGraph: {
    title: "Live: Probióticos na prática clínica, com a Dra. Vera Ângelo",
    description:
      "Na live, a Dra. Vera Ângelo mostra quando o probiótico tem evidência, por que a cepa importa e como indicar nos distúrbios intestinais.",
    url: "/live",
    type: "website",
    locale: "pt_BR",
  },
};

export default function LivePage() {
  const encerrada = liveDiciEncerrada();
  const oferta = ofertaAtiva(LIVE_DICI.courseSlug);

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* ── Painel da foto ── */}
      <div className="relative h-[56vw] min-h-[320px] max-h-[480px] lg:h-screen lg:max-h-none lg:sticky lg:top-0 overflow-hidden bg-[#003344]">
        <div className="absolute inset-0">
          <Image
            src="/instructors/dra-vera-angelo-live.webp"
            alt="Dra. Vera Ângelo"
            fill
            className="object-cover object-[center_15%] lg:object-center"
            priority
            sizes="(max-width: 1024px) 100vw, 50vw"
          />
          {/* Overlay gradiente */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#001820] via-[#001820]/10 to-[#001820]/5" />
        </div>

        {/* Logo branca — topo */}
        <div className="absolute top-6 left-6 z-10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/nuvem-ensino-branca.png" alt="NU.V.E.M Ensino" className="h-11 w-auto drop-shadow-md" />
        </div>

        {/* Legenda — rodapé */}
        <div className="absolute bottom-0 left-0 right-0 z-10 px-8 pb-8">
          <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-[#C9A84C] mb-2">
            Apresentação
          </p>
          <h2
            className="text-white text-2xl font-normal leading-snug"
            style={{ fontFamily: "Georgia, serif" }}
          >
            Dra. Vera Ângelo
          </h2>
          <p className="text-white/55 text-sm mt-1 leading-relaxed">
            Gastroenterologista<br className="hidden lg:block" /> CRM-MG 22284 · RQE 10411
          </p>
        </div>
      </div>

      {/* ── Painel do formulário ── */}
      <div className="bg-white flex flex-col justify-center px-8 py-14 lg:px-16 lg:py-20">
        {encerrada ? (
          <>
            <h1
              className="text-[#00475E] leading-[1.15] mb-4"
              style={{ fontFamily: "Georgia, serif", fontSize: "clamp(1.55rem, 3vw, 2.3rem)", fontWeight: "normal" }}
            >
              <em className="not-italic text-[#0C1E24]">Probióticos</em> na prática clínica: assista à
              gravação da live
            </h1>
            <p className="text-sm text-[#5C747A] leading-relaxed max-w-[44ch] mb-8">
              A live com a Dra. Vera Ângelo está completa no YouTube. E todas as aulas do Curso de
              Aperfeiçoamento em DICI também ficam gravadas, para você assistir no seu ritmo.
              {oferta && ` A condição especial de ${oferta.descontoPct}% vale até ${oferta.fimLabel}.`}
            </p>
            <a
              href={LIVE_DICI.gravacaoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full text-center py-4 rounded-xl bg-[#00475E] hover:bg-[#003344] text-white font-bold text-[15px] transition-all"
            >
              ▶ Assistir no YouTube
            </a>
            <Link
              href={`/cursos/${LIVE_DICI.courseSlug}`}
              className="w-full mt-3 text-center py-4 rounded-xl border border-[#00475E] text-[#00475E] hover:bg-[#00475E]/5 font-bold text-[15px] transition-all"
            >
              Conhecer o curso →
            </Link>
          </>
        ) : (
          <>
            {/* Badge ao vivo */}
            <div className="inline-flex items-center gap-2 bg-red-600 text-white text-[10px] font-black tracking-[0.18em] uppercase px-3.5 py-1.5 rounded-full w-fit mb-7 animate-pulse">
              <span className="w-1.5 h-1.5 rounded-full bg-white" />
              Live gratuita · {LIVE_DICI.dataCurta}
            </div>

            <h1
              className="text-[#00475E] leading-[1.15] mb-4"
              style={{ fontFamily: "Georgia, serif", fontSize: "clamp(1.55rem, 3vw, 2.3rem)", fontWeight: "normal" }}
            >
              <em className="not-italic text-[#0C1E24]">Probióticos</em> na prática clínica,
              com a Dra. Vera Ângelo
            </h1>

            <p className="text-sm text-[#5C747A] leading-relaxed max-w-[44ch] mb-7">
              {LIVE_DICI.dataLabel}, ao vivo e gratuito. A Dra. Vera Ângelo mostra quando o probiótico
              faz diferença e quando é só gasto, por que a cepa importa mais do que a marca e como
              indicar nos distúrbios intestinais do dia a dia.
            </p>

            {/* Box da condição */}
            <div className="flex items-start gap-3 bg-[#F5EDD4] border border-[#B8973A] rounded-xl px-4 py-3.5 mb-8">
              <span className="text-xl mt-0.5 shrink-0">🎁</span>
              <p className="text-sm text-[#0C1E24] leading-relaxed">
                <strong className="text-[#B8973A] font-bold">Condição especial até 29/11.</strong>
                <br />
                30% de desconto e 5x sem juros para entrar no Curso de Aperfeiçoamento em DICI. A Dra.
                Vera conta tudo no fim da live.
              </p>
            </div>

            <div className="h-px bg-[#D8D2C8] mb-8" />

            <LiveRegistrationForm />
          </>
        )}

        {/* Selos ISO + MEC */}
        <div className="mt-10 pt-8 border-t border-[#D8D2C8] flex justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/selos-iso-mec.png" alt="Certificações ISO 9001 e Reconhecido pelo MEC" className="h-20 w-auto" />
        </div>
      </div>
    </div>
  );
}
