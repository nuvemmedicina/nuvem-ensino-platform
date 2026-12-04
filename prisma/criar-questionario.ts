/**
 * Abre um questionário de lib/questionarios.ts e mostra o link secreto.
 * Se já existir, só mostra o link de novo (não apaga respostas).
 *
 * uso: npx tsx prisma/criar-questionario.ts <slug> [--novo-link]
 *   --novo-link  troca o segredo: o link antigo para de funcionar.
 */
import { randomBytes } from "node:crypto";
import { PrismaClient } from "@/app/generated/prisma/client";
import { PrismaNeon } from "@prisma/adapter-neon";
import { config } from "dotenv";
config({ path: ".env.local" });
import { QUESTIONARIOS } from "@/lib/questionarios";
import { APP_URL } from "@/lib/appUrl";

const prisma = new PrismaClient({ adapter: new PrismaNeon({ connectionString: process.env.DATABASE_URL! }) });
(async () => {
  const slug = process.argv[2];
  if (!slug || !QUESTIONARIOS[slug]) {
    console.error(`Questionário desconhecido. Opções: ${Object.keys(QUESTIONARIOS).join(", ")}`);
    process.exit(1);
  }
  const novoLink = process.argv.includes("--novo-link");
  const token = randomBytes(18).toString("base64url");
  const existente = await prisma.questionarioResposta.findUnique({ where: { slug }, select: { token: true } });
  const r = existente
    ? novoLink
      ? await prisma.questionarioResposta.update({ where: { slug }, data: { token }, select: { token: true } })
      : existente
    : await prisma.questionarioResposta.create({ data: { slug, token }, select: { token: true } });
  console.log(`${existente ? (novoLink ? "Link trocado" : "Já existia") : "Criado"}: ${APP_URL}/questionario/${slug}?k=${r.token}`);
  await prisma.$disconnect();
})();
