-- Questionários respondidos por link secreto, sem login.
CREATE TABLE "QuestionarioResposta" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "respostas" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "QuestionarioResposta_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "QuestionarioResposta_slug_key" ON "QuestionarioResposta"("slug");
