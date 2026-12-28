import { Link } from "@/i18n/navigation";

/** Último bloco das páginas: convida para a lista de cursos. */
export default function Convite({ titulo, texto, botao }: { titulo: string; texto: string; botao: string }) {
  return (
    <section className="in-convite">
      <div className="in-caixa">
        <div>
          <h2>{titulo}</h2>
          <p>{texto}</p>
        </div>
        <div className="ab-botoes">
          <Link href="/cursos" className="ab-botao ab-botao-cheio">{botao}</Link>
        </div>
      </div>
    </section>
  );
}
