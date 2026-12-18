/** Rótulo curto do arquivo para as listas de materiais: "PDF", "WORD", "SLIDES"... */
const ROTULOS: Record<string, string> = { doc: "WORD", docx: "WORD", ppt: "SLIDES", pptx: "SLIDES", xlsx: "EXCEL" };

export function tipoDoArquivo(url: string): string {
  const ext = url.split(/[?#]/)[0].split(".").pop()?.toLowerCase() ?? "";
  return ROTULOS[ext] ?? (/^[a-z]{2,4}$/.test(ext) ? ext.toUpperCase() : "PDF");
}
