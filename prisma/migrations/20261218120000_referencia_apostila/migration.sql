-- Separa, na aba Materiais, apostilas/slides/modelos (true) dos artigos (false).
ALTER TABLE "CourseReference" ADD COLUMN "apostila" BOOLEAN NOT NULL DEFAULT false;

-- Curso de testes respiratórios: apostilas (PT/ES/EN), slides das aulas e modelos para a clínica.
UPDATE "CourseReference" SET "apostila" = true WHERE "id" IN (
  'cmxmhd7b90000wk8nrjgixfly',
  'cmxmjl7np0000hc8n0qbf2urh',
  'cmxmjl9440001hc8nq543oe3w',
  'cmxnhe1bv0000688ndrb38d5d',
  'cmxnhe1p00001688nxufo1fkz',
  'cmxno5jlo00001g8n16cdjouf',
  'cmxnoqh9h00000k8nfr2n48ur',
  'cmxnousrw0000io8nfdf90nvg',
  'cmxnouvpl0001io8n202azseq',
  'cmxnouw3i0002io8n0r6mxxs8',
  'cmxnouwdc0003io8ngclry3iu',
  'cmxmhd84f0002wk8ne45813lt',
  'cmxmhd99d0004wk8njofm8241'
);
