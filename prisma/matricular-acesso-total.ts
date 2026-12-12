/**
 * Matricula as contas de acesso total (lib/acessoTotal.ts — a Dra. Vera) em todos
 * os cursos que já existem. Os cursos novos ganham a matrícula sozinhos.
 *
 *   npx tsx prisma/matricular-acesso-total.ts            # simulação: mostra o que faria
 *   npx tsx prisma/matricular-acesso-total.ts --aplicar  # grava
 */
import { PrismaClient } from "@/app/generated/prisma/client";
import { PrismaNeon } from "@prisma/adapter-neon";
import { config } from "dotenv";
import { EMAILS_ACESSO_TOTAL } from "@/lib/acessoTotal";

config({ path: ".env.local" });
const prisma = new PrismaClient({ adapter: new PrismaNeon({ connectionString: process.env.DATABASE_URL! }) });

async function main() {
  const aplicar = process.argv.includes("--aplicar");
  const contas = await prisma.user.findMany({ where: { email: { in: [...EMAILS_ACESSO_TOTAL] } }, select: { id: true, email: true } });
  const faltando = EMAILS_ACESSO_TOTAL.filter((e) => !contas.some((c) => c.email === e));
  if (faltando.length) console.log(`Sem conta no site: ${faltando.join(", ")}`);
  const cursos = await prisma.course.findMany({ select: { id: true, slug: true }, orderBy: { createdAt: "asc" } });

  let criar = 0, reativar = 0;
  for (const conta of contas) {
    const mats = await prisma.enrollment.findMany({ where: { userId: conta.id }, select: { id: true, courseId: true, status: true } });
    for (const curso of cursos) {
      const m = mats.find((x) => x.courseId === curso.id);
      if (m && (m.status === "ACTIVE" || m.status === "COMPLETED")) continue;
      if (m) reativar++; else criar++;
      console.log(`${m ? "reativar" : "criar"}  ${conta.email}  ${curso.slug}${m ? ` (estava ${m.status})` : ""}`);
      if (!aplicar) continue;
      if (m) await prisma.enrollment.update({ where: { id: m.id }, data: { status: "ACTIVE" } });
      else await prisma.enrollment.create({ data: { userId: conta.id, courseId: curso.id, status: "ACTIVE" } });
    }
  }
  console.log(`\n${cursos.length} cursos, ${contas.length} contas: ${criar} matrículas a criar, ${reativar} a reativar.`);
  console.log(aplicar ? "Gravado." : "SIMULAÇÃO — nada foi gravado. Use --aplicar.");
}

main().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => prisma.$disconnect());
