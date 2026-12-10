"use server";

import { refresh } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { calcularEstatisticas, chavesConquistadas } from "@/lib/gamification";

/**
 * Marca como abertas ("resgatadas") as medalhas que o aluno conquistou.
 *
 * As chaves vêm do cálculo feito aqui no servidor, nunca do navegador: o aluno
 * só consegue resgatar o que de fato conquistou. Sem `id`, resgata todas.
 */
export async function resgatarMedalhas(id?: string) {
  const session = await auth();
  if (!session?.user?.id) return;
  const userId = session.user.id;

  const stats = await calcularEstatisticas(userId);
  const chaves = chavesConquistadas(id ? stats.medalhas.filter((m) => m.id === id) : stats.medalhas);
  if (chaves.length === 0) return;

  await prisma.medalhaResgatada.createMany({
    data: chaves.map((chave) => ({ userId, chave })),
    skipDuplicates: true,
  });
  refresh();
}
