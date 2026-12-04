import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { QUESTIONARIOS, tokenConfere, type Respostas } from "@/lib/questionarios";
import QuestionarioForm from "./QuestionarioForm";

// Página privada, aberta só por link secreto: fora da busca e sem prévia.
export const metadata: Metadata = {
  title: "Questionário",
  robots: { index: false, follow: false },
};

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ k?: string }>;
};

export default async function QuestionarioPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { k } = await searchParams;
  const questionario = QUESTIONARIOS[slug];
  if (!questionario || !k) notFound();

  const registro = await prisma.questionarioResposta.findUnique({
    where: { slug },
    select: { token: true, respostas: true, updatedAt: true, createdAt: true },
  });
  // Link errado ou sem segredo: a mesma página de "não encontrado", sem dizer que o questionário existe.
  if (!registro || !tokenConfere(registro.token, k)) notFound();

  const jaRespondido = registro.updatedAt.getTime() - registro.createdAt.getTime() > 1000;
  return (
    <QuestionarioForm
      slug={slug}
      k={k}
      questionario={questionario}
      inicial={(registro.respostas ?? {}) as Respostas}
      salvoEm={jaRespondido ? registro.updatedAt.toISOString() : null}
    />
  );
}
