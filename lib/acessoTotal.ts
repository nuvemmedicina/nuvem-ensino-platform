import type { Prisma } from "@/app/generated/prisma/client";
import type { prisma } from "@/lib/prisma";

/**
 * Contas com acesso a todos os cursos, como alunas: a Dra. Vera Ângelo, diretora
 * científica, nas duas contas que ela usa (pedido da Ana em 11/12/2026).
 *
 * A área do aluno exige matrícula em cada curso, até para administradores, e é a
 * matrícula que guarda o progresso. Por isso estas contas são matriculadas sozinhas
 * em todo curso novo (garantirAcessoTotal), em vez de ganharem um atalho em cada tela.
 *
 * Como não são alunas pagantes, ficam fora das contagens: vagas, painel do admin e
 * painel do instrutor (semAcessoTotal). Para incluir alguém, acrescente o e-mail aqui
 * e rode prisma/matricular-acesso-total.ts para os cursos que já existem.
 */
export const EMAILS_ACESSO_TOTAL = [
  "veraluciaangeloandra@gmail.com", // principal, ADMIN, com senha
  "veraluciaangeloandrade@gmail.com", // a que ela usa com o Google
] as const;

/** Filtro de matrícula que deixa de fora as contas de acesso total. Use nas contagens. */
export const semAcessoTotal: Prisma.EnrollmentWhereInput = {
  user: { email: { notIn: [...EMAILS_ACESSO_TOTAL] } },
};

type Db = Prisma.TransactionClient | typeof prisma;

/**
 * Matricula as contas de acesso total no curso (ACTIVE, sem pagamento).
 * Matrícula pendente ou cancelada volta a ACTIVE; concluída fica como está.
 * Chame depois de criar ou duplicar um curso.
 */
export async function garantirAcessoTotal(db: Db, courseId: string): Promise<number> {
  const contas = await db.user.findMany({
    where: { email: { in: [...EMAILS_ACESSO_TOTAL] } },
    select: { id: true },
  });
  for (const { id: userId } of contas) {
    const atual = await db.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId } },
      select: { id: true, status: true },
    });
    if (!atual) {
      await db.enrollment.create({ data: { userId, courseId, status: "ACTIVE" } });
    } else if (atual.status !== "ACTIVE" && atual.status !== "COMPLETED") {
      await db.enrollment.update({ where: { id: atual.id }, data: { status: "ACTIVE" } });
    }
  }
  return contas.length;
}
