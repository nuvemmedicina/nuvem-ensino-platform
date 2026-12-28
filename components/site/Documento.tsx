type Parte = { title: string; text: string };

/** Privacidade e termos: índice de um lado (no computador), texto do outro. */
export default function Documento({
  titulo,
  atualizado,
  partes,
  children,
}: {
  titulo: string;
  atualizado: string;
  partes: Parte[];
  children?: React.ReactNode;
}) {
  return (
    <div>
      <section className="in-parte pg dc">
        <div className="in-caixa">
          <header className="pg-topo">
            <h1>{titulo}</h1>
            <p>{atualizado}</p>
          </header>
          <div className="dc-grade">
            <nav aria-label={titulo}>
              <ul>
                {partes.map(({ title }, i) => (
                  <li key={title}><a href={`#p${i + 1}`}>{title}</a></li>
                ))}
              </ul>
            </nav>
            <div>
              {partes.map(({ title, text }, i) => (
                <section key={title} id={`p${i + 1}`}>
                  <h2>{title}</h2>
                  <p>{text}</p>
                </section>
              ))}
              {children}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
