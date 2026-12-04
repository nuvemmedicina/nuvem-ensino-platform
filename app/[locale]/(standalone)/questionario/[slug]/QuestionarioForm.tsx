"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Pergunta, Questionario, Respostas } from "@/lib/questionarios";

type Props = {
  slug: string;
  k: string;
  questionario: Questionario;
  inicial: Respostas;
  salvoEm: string | null;
};

type Estado = { tipo: "neutro" | "ok" | "erro"; texto: string };

const hora = (iso: string) => {
  const d = new Date(iso);
  return `${d.toLocaleDateString("pt-BR")} às ${d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`;
};
const vazio = (v: string | string[] | undefined) => (Array.isArray(v) ? v.length === 0 : !v);
const visivel = (p: Pergunta, r: Respostas) => {
  if (!p.se) return true;
  const v = r[p.se.id];
  return (Array.isArray(v) ? v : [v]).some((x) => typeof x === "string" && p.se!.valores.includes(x));
};

export default function QuestionarioForm({ slug, k, questionario, inicial, salvoEm }: Props) {
  const [respostas, setRespostas] = useState<Respostas>(inicial);
  const [estado, setEstado] = useState<Estado>(
    salvoEm
      ? { tipo: "ok", texto: `Última versão salva em ${hora(salvoEm)}.` }
      : { tipo: "neutro", texto: "As respostas são salvas sozinhas enquanto você escreve." },
  );
  const ultimoSalvo = useRef(JSON.stringify(inicial));
  const salvando = useRef(false);
  const pendente = useRef<Respostas | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const perguntas = useMemo(() => questionario.secoes.flatMap((s) => s.perguntas), [questionario]);
  const visiveis = perguntas.filter((p) => visivel(p, respostas));
  const feitas = visiveis.filter((p) => !vazio(respostas[p.id])).length;

  const salvar = useCallback(
    async (r: Respostas) => {
      const json = JSON.stringify(r);
      if (json === ultimoSalvo.current) {
        setEstado((e) => (e.tipo === "erro" ? e : { tipo: "ok", texto: "Tudo salvo." }));
        return;
      }
      // Uma gravação por vez: o que chegar durante uma gravação espera a vez
      // e sai em seguida, sempre com a versão mais recente.
      if (salvando.current) {
        pendente.current = r;
        return;
      }
      salvando.current = true;
      let atual: Respostas | null = r;
      while (atual) {
        const corpo = JSON.stringify(atual);
        setEstado({ tipo: "neutro", texto: "Salvando…" });
        try {
          const res = await fetch(`/api/questionario/${encodeURIComponent(slug)}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ k, respostas: atual }),
          });
          const data = (await res.json().catch(() => null)) as { salvoEm?: string; error?: string } | null;
          if (!res.ok || !data?.salvoEm) throw new Error(data?.error || "Falha ao salvar.");
          ultimoSalvo.current = corpo;
          setEstado({ tipo: "ok", texto: `Salvo em ${hora(data.salvoEm)}. A Ana já pode ver.` });
        } catch {
          setEstado({ tipo: "erro", texto: "Não foi possível salvar agora. Confira a internet e toque em Salvar de novo." });
        }
        atual = pendente.current;
        pendente.current = null;
      }
      salvando.current = false;
    },
    [k, slug],
  );

  // Salva sozinho 1,5 s depois da última alteração.
  useEffect(() => {
    if (JSON.stringify(respostas) === ultimoSalvo.current) return;
    setEstado({ tipo: "neutro", texto: "Alterações ainda não salvas…" });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void salvar(respostas), 1500);
    return () => clearTimeout(timer.current);
  }, [respostas, salvar]);

  // Avisa antes de fechar a página com alteração ainda não salva.
  useEffect(() => {
    const aviso = (e: BeforeUnloadEvent) => {
      if (JSON.stringify(respostas) !== ultimoSalvo.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", aviso);
    return () => window.removeEventListener("beforeunload", aviso);
  }, [respostas]);

  const definir = (id: string, valor: string | string[]) => setRespostas((r) => ({ ...r, [id]: valor }));
  const alternar = (id: string, opcao: string) =>
    setRespostas((r) => {
      const atual = Array.isArray(r[id]) ? (r[id] as string[]) : [];
      return { ...r, [id]: atual.includes(opcao) ? atual.filter((o) => o !== opcao) : [...atual, opcao] };
    });

  const campo =
    "w-full rounded-lg border border-border bg-white px-3 py-2.5 text-base text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary";
  const opcao =
    "flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-border bg-white px-3 py-2 text-[15px] has-[:checked]:border-primary has-[:checked]:bg-accent has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary";

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="bg-primary px-4 pb-8 pt-10 text-primary-foreground sm:px-8 sm:pt-14">
        <div className="mx-auto max-w-2xl">
          <p className="mb-3 text-sm opacity-80">{questionario.marca}</p>
          <h1 className="text-balance text-3xl font-bold leading-tight sm:text-4xl">{questionario.titulo}</h1>
          <p className="mt-3 opacity-90">{questionario.intro}</p>
          <div className="mt-6 flex items-center gap-3 text-sm">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/25">
              <div
                className="h-full rounded-full bg-white transition-[width] duration-300 motion-reduce:transition-none"
                style={{ width: `${visiveis.length ? (feitas / visiveis.length) * 100 : 0}%` }}
              />
            </div>
            <span>
              {feitas} de {visiveis.length} respondidas
            </span>
          </div>
        </div>
      </header>

      <main className="px-4 pb-40 sm:px-8">
        <div className="mx-auto max-w-2xl">
          {questionario.jaDefinido?.length ? (
            <div className="mt-6 rounded-xl border border-border bg-surface p-4 text-[15px]">
              <p className="font-semibold">Já definido</p>
              <ul className="mt-1 list-disc pl-5">
                {questionario.jaDefinido.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
          ) : null}

          <form onSubmit={(e) => e.preventDefault()} noValidate>
            {questionario.secoes.map((secao, i) => (
              <section key={secao.titulo} className="mt-9">
                <h2 className="mb-3 text-xl font-semibold">
                  {i + 1}. {secao.titulo}
                </h2>
                {secao.perguntas
                  .filter((p) => visivel(p, respostas))
                  .map((p) => {
                    const dica = p.dica ? <span className="mt-0.5 block text-sm font-normal text-muted">{p.dica}</span> : null;
                    if (p.tipo === "r" || p.tipo === "c") {
                      const marcados = respostas[p.id];
                      return (
                        <fieldset key={p.id} className="mb-3 rounded-xl border border-border bg-surface p-4">
                          <legend className="contents">
                            <span className="mb-3 block font-semibold">
                              {p.label}
                              {dica}
                            </span>
                          </legend>
                          <div className="grid gap-2">
                            {p.opcoes!.map((o) => (
                              <label key={o} className={opcao}>
                                <input
                                  type={p.tipo === "r" ? "radio" : "checkbox"}
                                  name={p.id}
                                  value={o}
                                  checked={p.tipo === "r" ? marcados === o : Array.isArray(marcados) && marcados.includes(o)}
                                  onChange={() => (p.tipo === "r" ? definir(p.id, o) : alternar(p.id, o))}
                                  className="h-5 w-5 flex-none accent-[#00475E]"
                                />
                                {o}
                              </label>
                            ))}
                          </div>
                        </fieldset>
                      );
                    }
                    const valor = typeof respostas[p.id] === "string" ? (respostas[p.id] as string) : "";
                    return (
                      <div key={p.id} className="mb-3 rounded-xl border border-border bg-surface p-4">
                        <label htmlFor={`q-${p.id}`} className="mb-3 block font-semibold">
                          {p.label}
                          {dica}
                        </label>
                        {p.tipo === "a" ? (
                          <textarea
                            id={`q-${p.id}`}
                            value={valor}
                            onChange={(e) => definir(p.id, e.target.value)}
                            rows={4}
                            className={`${campo} resize-y`}
                          />
                        ) : (
                          <input
                            id={`q-${p.id}`}
                            type={p.tipo === "n" ? "number" : "text"}
                            inputMode={p.tipo === "n" ? "numeric" : undefined}
                            min={p.tipo === "n" ? 0 : undefined}
                            value={valor}
                            onChange={(e) => definir(p.id, e.target.value)}
                            className={campo}
                          />
                        )}
                      </div>
                    );
                  })}
              </section>
            ))}
          </form>
        </div>
      </main>

      <div className="fixed inset-x-0 bottom-0 border-t border-border bg-surface px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:px-8">
        <div className="mx-auto flex max-w-2xl flex-wrap items-center gap-3">
          <span
            role="status"
            className={`min-w-0 flex-1 basis-56 text-sm ${
              estado.tipo === "erro" ? "text-red-700" : estado.tipo === "ok" ? "text-primary" : "text-muted"
            }`}
          >
            {estado.texto}
          </span>
          <button
            type="button"
            onClick={() => {
              clearTimeout(timer.current);
              void salvar(respostas);
            }}
            className="min-h-11 rounded-lg bg-primary px-6 font-semibold text-primary-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 max-sm:flex-1"
          >
            Salvar
          </button>
        </div>
      </div>
    </div>
  );
}
