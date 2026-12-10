-- Medalhas que o aluno já resgatou na página de Conquistas.
CREATE TABLE "MedalhaResgatada" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "chave" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MedalhaResgatada_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "MedalhaResgatada_userId_chave_key" ON "MedalhaResgatada"("userId", "chave");

ALTER TABLE "MedalhaResgatada" ADD CONSTRAINT "MedalhaResgatada_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
