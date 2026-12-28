import Image from "next/image";
import { Link } from "@/i18n/navigation";

export const reais = (valor: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor);

export type DadosCartao = {
  slug: string;
  titulo: string;
  tipo: string;
  horas: string;
  professor: string | null;
  capa: string | null;
  preco: number;
  /** Selo do desconto e preço final, quando há oferta ativa */
  oferta?: { selo: string; preco: number } | null;
  resumo?: string | null;
  vagas?: string | null;
};

/** Cartão de curso da página inicial e de /cursos. Vai dentro de .in-grade. */
export default function CartaoCurso({
  curso,
  textos,
  titulo: Titulo = "h3",
  capaPrimeiro,
}: {
  curso: DadosCartao;
  textos: { gratuito: string; saibaMais: string };
  titulo?: "h2" | "h3";
  /** Só no primeiro cartão de /cursos, que já aparece sem rolar */
  capaPrimeiro?: boolean;
}) {
  return (
    <li className="in-curso">
      <div className="in-capa">
        {curso.capa && <Image src={curso.capa} alt="" fill preload={capaPrimeiro} sizes="(min-width: 1240px) 590px, (min-width: 700px) 50vw, 100vw" />}
      </div>
      <div className="in-curso-texto">
        <p className="in-tipo">
          <b>{curso.tipo}</b> <span>{curso.horas}</span>
        </p>
        <Titulo>
          <Link href={{ pathname: "/cursos/[slug]", params: { slug: curso.slug } }}>{curso.titulo}</Link>
        </Titulo>
        <p className="in-prof">{curso.professor}</p>
        {curso.resumo && <p className="in-resumo">{curso.resumo}</p>}
        <div className="in-compra">
          <p className="in-preco">
            {curso.vagas && <span className="in-oferta">{curso.vagas}</span>}
            {curso.oferta && (
              <span className="in-oferta">
                {curso.oferta.selo} <s>{reais(curso.preco)}</s>
              </span>
            )}
            {curso.preco === 0 ? textos.gratuito : reais(curso.oferta?.preco ?? curso.preco)}
          </p>
          {/* O título já é o link do cartão inteiro */}
          <span className="in-botao" aria-hidden="true">{textos.saibaMais}</span>
        </div>
      </div>
    </li>
  );
}
