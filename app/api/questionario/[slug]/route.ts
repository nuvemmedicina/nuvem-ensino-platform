import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { QUESTIONARIOS, limparRespostas, tokenConfere, type Respostas } from "@/lib/questionarios";

/**
 * Salva as respostas de um questionário aberto por link secreto. Sem login:
 * quem tem o link (?k=) pode responder. Cada chamada grava o formulário
 * inteiro, então a última versão salva é a que vale.
 */
export async function PUT(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const questionario = QUESTIONARIOS[slug];
  if (!questionario) return NextResponse.json({ error: "Questionário não encontrado." }, { status: 404 });

  const body = (await req.json().catch(() => null)) as { k?: unknown; respostas?: unknown } | null;
  if (!body) return NextResponse.json({ error: "Corpo inválido." }, { status: 400 });

  const registro = await prisma.questionarioResposta.findUnique({
    where: { slug },
    select: { id: true, token: true, respostas: true },
  });
  if (!registro || !tokenConfere(registro.token, body.k)) {
    return NextResponse.json({ error: "Link inválido." }, { status: 404 });
  }

  // Respostas a perguntas que já saíram do questionário ficam guardadas:
  // o formulário não as mostra nem as envia, mas elas não se perdem.
  const idsAtuais = new Set(questionario.secoes.flatMap((s) => s.perguntas.map((p) => p.id)));
  const anteriores = (registro.respostas ?? {}) as Respostas;
  const antigas = Object.fromEntries(Object.entries(anteriores).filter(([id]) => !idsAtuais.has(id)));
  const respostas = { ...antigas, ...limparRespostas(questionario, body.respostas) };
  const salvo = await prisma.questionarioResposta.update({
    where: { id: registro.id },
    data: { respostas },
    select: { updatedAt: true },
  });
  return NextResponse.json({ ok: true, salvoEm: salvo.updatedAt.toISOString() });
}
