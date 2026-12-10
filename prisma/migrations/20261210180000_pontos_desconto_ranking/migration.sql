-- Pontos de Conquistas usados como desconto na compra (lib/pontos.ts).
ALTER TABLE "Payment" ADD COLUMN "pontosUsados" INTEGER;

-- Ranking semanal opcional, com apelido.
ALTER TABLE "User" ADD COLUMN "rankingAtivo" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "User" ADD COLUMN "rankingApelido" TEXT;
