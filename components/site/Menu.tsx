"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useTransition,
  type FocusEvent,
  type PointerEvent as PonteiroReact,
  type ReactNode,
} from "react";
import { useParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import type { CursoDoMenu } from "@/lib/cursosDoMenu";
import { LOGO_CAIXA, NUVEM, SETA_DESCE, SETA_SOBE } from "./tracado-nuvem";

const useEfeitoDeLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;

const BLOG = "https://nuvemmedicina.com.br/blog/";
const CLINICA = "https://nuvemmedicina.com.br/";
const IDIOMAS = [
  { id: "pt", nome: "Português" },
  { id: "en", nome: "English" },
  { id: "es", nome: "Español" },
] as const;

const Icone = ({ nome, children }: { nome: string; children: ReactNode }) => (
  <svg className={`mn-icone mn-icone-${nome}`} viewBox="0 0 24 24" aria-hidden="true">
    {children}
  </svg>
);

/** A parte com a classe "gesto" se mexe uma vez quando o item é apontado. */
const ICONES = {
  inicio: (
    <Icone nome="inicio">
      <path d="M3.5 11 12 4l8.5 7M6 9.500V20h12V9.5" />
      <path className="gesto" d="M10 20v-5.500h4V20" />
    </Icone>
  ),
  cursos: (
    <Icone nome="cursos">
      <rect x="3" y="4.5" width="18" height="12.5" rx="2.5" />
      <path d="M8.5 20.500h7" />
      <path className="gesto" d="m10.3 8.2 4.2 2.55-4.2 2.550Z" />
    </Icone>
  ),
  instrutores: (
    <Icone nome="instrutores">
      <circle className="gesto" cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.900a3.5 3.5 0 0 1 0 6.200M18.5 14.600c1.9.9 3 2.8 3 5.4" />
    </Icone>
  ),
  livros: (
    <Icone nome="livros">
      <path d="M4 4.500h4V20H4ZM8 7h4v13H8Z" />
      <path className="gesto" d="m13.2 7.6 3.8-1.1 3.4 12.4-3.8 1.100Z" />
    </Icone>
  ),
  sobre: (
    <Icone nome="sobre">
      <circle cx="12" cy="12" r="8.8" />
      <path className="gesto" d="M12 11.200v5M12 7.700v.1" />
    </Icone>
  ),
  blog: (
    <Icone nome="blog">
      <path d="M12 20h8.5" />
      <path className="gesto" d="M4 20l1-4L16.2 4.800a2.05 2.05 0 0 1 2.9 0l.1.1a2.05 2.05 0 0 1 0 2.900L8 19Z" />
    </Icone>
  ),
  entrar: (
    <Icone nome="entrar">
      <path d="M13.5 4H18a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4.5" />
      <path className="gesto" d="M4 12h10.500M11 8.300l3.7 3.7-3.7 3.7" />
    </Icone>
  ),
};

type Rota = "/" | "/cursos" | "/instrutores" | "/livros" | "/sobre";
type Id = "inicio" | "cursos" | "instrutores" | "livros" | "sobre" | "blog";

const ITENS: { id: Id; chave: string; rota?: Rota }[] = [
  { id: "inicio", chave: "home", rota: "/" },
  { id: "cursos", chave: "courses" },
  { id: "instrutores", chave: "instructors", rota: "/instrutores" },
  { id: "livros", chave: "books", rota: "/livros" },
  { id: "sobre", chave: "about", rota: "/sobre" },
  { id: "blog", chave: "blog" },
];

function itemDaPagina(caminho: string): Id | null {
  if (caminho === "/") return "inicio";
  return ITENS.find((i) => i.id !== "inicio" && caminho.startsWith(`/${i.id}`))?.id ?? null;
}

function Marca() {
  return (
    <svg className="mn-simbolo" viewBox={LOGO_CAIXA} aria-hidden="true">
      <path d={NUVEM} />
      <path d={SETA_DESCE} />
      <path d={SETA_SOBE} />
    </svg>
  );
}

export default function Menu({ cursos }: { cursos: CursoDoMenu[] }) {
  const t = useTranslations("nav");
  const idioma = useLocale();
  const caminho = usePathname();
  const rota = useRouter();
  const params = useParams();
  const [, trocar] = useTransition();

  const [aberto, setAberto] = useState(false);
  const [listaAberta, setListaAberta] = useState(false);
  const [apontado, setApontado] = useState<Id | null>(null);

  const raiz = useRef<HTMLElement>(null);
  const nav = useRef<HTMLElement>(null);
  const gota = useRef<HTMLSpanElement>(null);
  const botao = useRef<HTMLButtonElement>(null);
  const botaoCursos = useRef<HTMLButtonElement>(null);
  const alvos = useRef<Partial<Record<Id, HTMLElement | null>>>({});
  const topoAntes = useRef<number | null>(null);

  const atual = itemDaPagina(caminho);
  const slugAtual = caminho === "/cursos/[slug]" ? String(params.slug ?? "") : null;

  const fechar = useCallback(() => {
    setAberto(false);
    setListaAberta(false);
    setApontado(null);
  }, []);

  // A gota: a borda da frente corre e a de trás demora, então ela estica no
  // caminho até o item apontado. Sem item apontado, volta para a página atual.
  const alvo = apontado ?? (listaAberta ? "cursos" : atual);
  const pousar = useCallback(
    (comMovimento: boolean) => {
      const g = gota.current;
      const n = nav.current;
      const el = alvo ? alvos.current[alvo] : null;
      if (!g || !n) return;
      if (!el || !el.offsetHeight) {
        g.style.opacity = "0";
        topoAntes.current = null;
        return;
      }
      let topo = 0;
      for (let e: HTMLElement | null = el; e && e !== n; e = e.offsetParent as HTMLElement | null) topo += e.offsetTop;
      const antes = topoAntes.current;
      g.dataset.sentido = !comMovimento || antes === null || antes === topo ? "parada" : topo > antes ? "desce" : "sobe";
      g.style.opacity = "1";
      g.style.top = `${topo}px`;
      g.style.bottom = `${n.clientHeight - topo - el.offsetHeight}px`;
      topoAntes.current = topo;
    },
    [alvo],
  );
  useEfeitoDeLayout(() => pousar(true), [pousar]);
  useEffect(() => {
    const n = nav.current;
    if (!n) return;
    const ro = new ResizeObserver(() => pousar(false));
    ro.observe(n);
    return () => ro.disconnect();
  }, [pousar]);

  const algoAberto = aberto || listaAberta;
  useEffect(() => {
    if (!algoAberto) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const dentro = raiz.current?.contains(document.activeElement);
      const volta = aberto ? botao.current : botaoCursos.current;
      fechar();
      if (dentro) volta?.focus();
    };
    const fora = (e: PointerEvent) => {
      if (!raiz.current?.contains(e.target as Node)) fechar();
    };
    document.addEventListener("keydown", tecla);
    document.addEventListener("pointerdown", fora);
    return () => {
      document.removeEventListener("keydown", tecla);
      document.removeEventListener("pointerdown", fora);
    };
  }, [algoAberto, aberto, fechar]);

  // Saiu do menu pelo teclado: fecha, para não cobrir o conteúdo.
  const aoSairFoco = (e: FocusEvent<HTMLElement>) => {
    const destino = e.relatedTarget as Node | null;
    if (destino && !e.currentTarget.contains(destino)) fechar();
  };

  const apontar = (id: Id) => ({
    onPointerEnter: (e: PonteiroReact) => {
      if (e.pointerType === "mouse") setApontado(id);
    },
    onFocus: (e: FocusEvent<HTMLElement>) => {
      if (e.currentTarget.matches(":focus-visible")) setApontado(id);
    },
    onBlur: () => setApontado(null),
  });

  const mudarIdioma = (novo: string) => {
    fechar();
    trocar(() => {
      rota.replace(
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        { pathname: caminho, params: params as any },
        { locale: novo },
      );
    });
  };

  const grupos = [
    { nome: t("online"), lista: cursos.filter((c) => c.online) },
    { nome: t("inPerson"), lista: cursos.filter((c) => !c.online) },
  ].filter((g) => g.lista.length > 0);

  return (
    <header ref={raiz} className="mn" data-aberto={aberto} data-lista={listaAberta} onBlur={aoSairFoco}>
      <span className="mn-vidro" aria-hidden="true" />

      <div className="mn-topo">
        <Link href="/" className="mn-marca" aria-label={`NU.V.E.M Ensino: ${t("home")}`} onClick={fechar}>
          <Marca />
          <span className="mn-nome">
            NU.V.E.M <b>Ensino</b>
          </span>
        </Link>
        <button
          ref={botao}
          type="button"
          className="mn-botao"
          aria-expanded={aberto}
          aria-controls="mn-corpo"
          aria-label={aberto ? t("closeMenu") : t("openMenu")}
          onClick={() => (aberto ? fechar() : setAberto(true))}
        >
          <span>{aberto ? t("close") : t("menu")}</span>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m9 5 7 7-7 7" />
          </svg>
        </button>
      </div>

      <div id="mn-corpo" className="mn-corpo">
        <div className="mn-miolo">
          <nav ref={nav} aria-label={t("main")} onPointerLeave={() => setApontado(null)}>
            <span ref={gota} className="mn-gota" data-sentido="parada" aria-hidden="true" />
            <ul>
              {ITENS.map(({ id, chave, rota: href }) => {
                const guardar = (el: HTMLElement | null) => void (alvos.current[id] = el);
                const dentro = (
                  <>
                    {ICONES[id]}
                    <span className="mn-rotulo">{t(chave)}</span>
                  </>
                );
                if (id === "cursos")
                  return (
                    <li key={id}>
                      <button
                        ref={(el) => {
                          guardar(el);
                          botaoCursos.current = el;
                        }}
                        type="button"
                        className="mn-item"
                        data-atual={atual === id || undefined}
                        aria-expanded={listaAberta}
                        aria-controls="mn-cursos"
                        onClick={() => setListaAberta((v) => !v)}
                        {...apontar(id)}
                      >
                        {dentro}
                        <svg className="mn-seta" viewBox="0 0 24 24" aria-hidden="true">
                          <path d="m9 5 7 7-7 7" />
                        </svg>
                      </button>
                      <div id="mn-cursos" className="mn-cursos">
                        <div className="mn-cursos-miolo">
                          <Link
                            href="/cursos"
                            className="mn-todos"
                            aria-current={caminho === "/cursos" ? "page" : undefined}
                            onClick={fechar}
                          >
                            {t("allCourses")}
                          </Link>
                          {grupos.map((g) => (
                            <div key={g.nome} className="mn-grupo">
                              <p>{g.nome}</p>
                              <ul>
                                {g.lista.map((c) => (
                                  <li key={c.slug}>
                                    <Link
                                      href={{ pathname: "/cursos/[slug]", params: { slug: c.slug } }}
                                      aria-current={slugAtual === c.slug ? "page" : undefined}
                                      onClick={fechar}
                                    >
                                      {c.titulo}
                                    </Link>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          ))}
                        </div>
                      </div>
                    </li>
                  );
                return (
                  <li key={id}>
                    {href ? (
                      <Link
                        ref={guardar}
                        href={href}
                        className="mn-item"
                        aria-current={atual === id ? "page" : undefined}
                        onClick={fechar}
                        {...apontar(id)}
                      >
                        {dentro}
                      </Link>
                    ) : (
                      <a
                        ref={guardar}
                        href={BLOG}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mn-item"
                        onClick={fechar}
                        {...apontar(id)}
                      >
                        {dentro}
                        <span className="sr-only"> ({t("newTab")})</span>
                      </a>
                    )}
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="mn-pe">
            <div className="mn-idiomas" role="group" aria-label={t("language")}>
              {IDIOMAS.map(({ id, nome }) => (
                <button
                  key={id}
                  type="button"
                  lang={id}
                  aria-label={aberto ? nome : `${t("language")}: ${nome}`}
                  aria-pressed={idioma === id}
                  onClick={() => (aberto ? mudarIdioma(id) : setAberto(true))}
                >
                  {id.toUpperCase()}
                </button>
              ))}
            </div>
            <a className="mn-clinica" href={CLINICA} target="_blank" rel="noopener noreferrer">
              {t("nuchemMedicina")}
              <span className="sr-only"> ({t("newTab")})</span>
            </a>
            <Link href="/entrar" className="mn-entrar">
              {ICONES.entrar}
              <span>{t("signIn")}</span>
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
