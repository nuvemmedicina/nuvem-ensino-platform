/**
 * Mostra as respostas de um questionário, na ordem das perguntas.
 * uso: npx tsx prisma/ler-questionario.ts <slug> [--json]
 */
import { PrismaClient } from "@/app/generated/prisma/client";
import { PrismaNeon } from "@prisma/adapter-neon";
import { config } from "dotenv";
config({ path: ".env.local" });
import { QUESTIONARIOS, type Respostas } from "@/lib/questionarios";

const prisma = new PrismaClient({ adapter: new PrismaNeon({ connectionString: process.env.DATABASE_URL! }) });
(async () => {
  const slug = process.argv[2];
  const q = slug ? QUESTIONARIOS[slug] : undefined;
  if (!q) {
    console.error(`Questionário desconhecido. Opções: ${Object.keys(QUESTIONARIOS).join(", ")}`);
    process.exit(1);
  }
  const reg = await prisma.questionarioResposta.findUnique({ where: { slug }, select: { respostas: true, createdAt: true, updatedAt: true } });
  if (!reg) {
    console.log("Ainda não foi criado. Rode prisma/criar-questionario.ts primeiro.");
  } else if (process.argv.includes("--json")) {
    console.log(JSON.stringify(reg.respostas, null, 2));
  } else {
    const r = (reg.respostas ?? {}) as Respostas;
    const respondido = reg.updatedAt.getTime() - reg.createdAt.getTime() > 1000;
    console.log(`${q.titulo}\n${respondido ? `Última gravação: ${reg.updatedAt.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}` : "Ainda sem respostas."}\n`);
    q.secoes.forEach((s, i) => {
      console.log(`${i + 1}. ${s.titulo}`);
      for (const p of s.perguntas) {
        const v = r[p.id];
        const txt = Array.isArray(v) ? v.join(", ") : v;
        console.log(`  - ${p.label}: ${txt || "—"}`);
      }
    });
    const ids = new Set(q.secoes.flatMap((s) => s.perguntas.map((p) => p.id)));
    const antigas = Object.entries(r).filter(([id]) => !ids.has(id));
    if (antigas.length) {
      console.log("\nRespostas a perguntas que saíram do questionário");
      for (const [id, v] of antigas) console.log(`  - ${id}: ${Array.isArray(v) ? v.join(", ") : v}`);
    }
  }
  await prisma.$disconnect();
})();
