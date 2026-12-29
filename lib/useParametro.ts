import { useSyncExternalStore } from "react";

const semAviso = () => () => {};

/**
 * Lê um parâmetro do endereço (?nome=valor) depois que a página abre.
 * Com o useSearchParams, as páginas fixas saíam do servidor sem o formulário:
 * ele só aparecia no fim do carregamento e empurrava a tela.
 */
export function useParametro(nome: string): string | null {
  return useSyncExternalStore(
    semAviso,
    () => new URLSearchParams(window.location.search).get(nome),
    () => null
  );
}

/** Falso até os botões responderem ao clique. */
export function usePronto(): boolean {
  return useSyncExternalStore(semAviso, () => true, () => false);
}
