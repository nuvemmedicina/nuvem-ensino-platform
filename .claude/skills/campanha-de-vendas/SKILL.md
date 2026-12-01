---
name: campanha-de-vendas
description: Use ao planejar, executar ou fechar uma campanha de vendas de curso da NU.V.E.M Ensino (oferta por tempo limitado, cupom, live de lançamento, e-mails, WhatsApp, Google Ads, Instagram e relatório final). Traz o roteiro e os aprendizados da Black November do DICI (nov/2026).
---

# Campanha de vendas de curso

Roteiro tirado da campanha **Black November do DICI** (01 a 30/11/2026): reabriu as vendas de um curso que já tinha começado em agosto e estava parado (0 vendas em setembro, 1 em outubro). Resultado: **21 matrículas pagas** em um mês, com investimento pequeno em anúncios. O formato e o passo a passo estão em [referencia-black-november-dici.md](referencia-black-november-dici.md).

Use este roteiro para qualquer curso; troque o slug, o cupom e as datas.

## Os 7 aprendizados que mais pesaram

1. **A live vende.** 17 das 21 matrículas saíram do dia da live em diante. A oferta sozinha, durante 24 dias, trouxe 4. Planeje a campanha em volta da live e deixe a oferta aberta só alguns dias depois dela.
2. **O WhatsApp fecha a venda.** 11 das 21 vieram de links com UTM mandados no WhatsApp. O e-mail avisa; a conversa individual converte. Tenha mensagens prontas e um link com cupom já aplicado para cada pessoa que pergunta.
3. **Comece a divulgar a live cedo.** Com a data mudada uma semana antes, a live tinha 5 inscritos; ela chegou a 125 só com divulgação intensa nos últimos dias. Abra as inscrições com pelo menos 2 semanas e não mude a data depois de anunciada.
4. **Verba de anúncio precisa estar disponível no primeiro dia.** O Google Ads ficou 18 dias sem rodar porque o Pix só compensou em 18/11, e trouxe 1 venda. Deposite e confira a campanha (só Rede de Pesquisa, palavras específicas, negativas) antes de a oferta começar.
5. **Desconto maior para lista fechada não bastou.** 142 pessoas receberam código pessoal de 50% por e-mail; 1 comprou. Lista fria responde mal mesmo com desconto alto; prefira convidar para a live.
6. **A cota de e-mail derruba a campanha.** A Resend tem cerca de 200 e-mails por dia. Em 23 e 25/11 os disparos estouraram a cota e lembretes da live não chegaram. Some todos os envios do dia (alunos, lembretes, campanha) antes de disparar, e suba o plano na semana da live.
7. **Prender o cupom ao curso.** O cupom público vazou para outro curso. Desde o PR #120 o `Coupon.courseId` limita o cupom; preencha "Vale para" em /admin/cupons ao criar.

## Regras que não mudam

- **Nada sai sem o "pode enviar" da Ana no dia**: e-mail em massa, WhatsApp em lote, post, anúncio. Texto aprovado antes não autoriza o disparo.
- **Merge de PR só com o "pode incorporar" da Ana.**
- **Nunca inventar números.** Todo dado do relatório vem do banco (Payment, Enrollment, LiveLead, EmailLog) ou do CSV do GA4. Se faltar (ex.: gasto real do Meta), escreva "a confirmar".
- **Marca no feminino**: "NU.V.E.M Ensino" ou "NUVEM Ensino", sempre "a/da/pela".
- **Professores**: Dra. Vera primeiro, Dra. Eliane em seguida, sempre com o cargo.
- **Dados pessoais** (listas, CSVs com nome, e-mail, telefone) ficam em `campanha-<curso>/`, fora do git (`.git/info/exclude`). Nunca em commit, PR ou documento compartilhado.
- **Excluir quem já é aluno** das mensagens de oferta: filtre por e-mail **e por nome**, porque há alunos com conta duplicada (login com Google).
- **Lista sem consentimento** (ex.: live antiga sem aceite de comunicações): o e-mail diz de onde veio o contato e tem link de descadastro.
- **Link da transmissão não vai na página de inscrição** antes da live: a página capta inscrições; o link vai por e-mail e WhatsApp a quem se inscreveu. Depois da live, a gravação pode ir para o site.

## Roteiro

### 1. Planejar (2 a 4 semanas antes)
- Defina com a Ana e a Dra. Vera: desconto público, prazo, parcelas, data e tema da live, verba por canal e meta de matrículas.
- Pense em quem já pagou o preço cheio: oferta curta e com motivo claro (data comemorativa, live).
- Para curso já iniciado, deixe claro que tudo fica gravado e o prazo de acesso de quem entra agora.

### 2. Montar no site
- **Oferta**: acrescente um item em `OFERTAS` em [lib/ofertas.ts](../../../lib/ofertas.ts) (slug, cupom, desconto, parcelas, início, fim, `fimLabel`, aviso). A faixa entra e sai sozinha pelas datas. Para conferir antes, use `OFERTA_AGORA` no `.env.local`.
- **Cupom**: crie em /admin/cupons com "Vale para" = o curso e validade igual ao fim da oferta. Teste com `POST /api/coupons/validate` `{code, courseSlug}`, inclusive em outro curso (deve recusar).
- **Live**: configure `lib/live-dici.ts` (ou um equivalente) com `eventSlug`, data, `fim` e `courseSlug`. A página /live pede inscrição com aceite de comunicações e, depois do `fim`, passa a mandar para o curso.
- **Destaques**: /links (bio do Instagram), slide da home ([lib/hero-slides.ts](../../../lib/hero-slides.ts)) e página do curso. Tudo condicionado às datas, para não ficar texto vencido.
- **UTM em todo link**: `utm_source` (whatsapp, email, instagram, google), `utm_medium` e `utm_campaign` (nome da campanha). É o que permite dizer de onde veio cada venda.
- Depois do merge, confira em produção com curl/navegador.

### 3. Comunicar
- **E-mails da live** (modelo em `prisma/enviar-emails-live-probioticos.ts` e `montarEmailLiveProbioticos` em `lib/email.ts`): véspera, dia (manhã), 1 hora antes, gravação, oferta e último dia. Cada etapa: `--previa`, `--teste` para a Ana, `--enviar` só com o ok dela. Os scripts pulam quem já tem `SENT` no `EmailLog`, então dá para rodar de novo depois de uma falha de cota.
- **Sem preço nas peças e nos e-mails**: só "30%, 5x sem juros". O preço aparece na página do curso.
- **WhatsApp**: mensagem curta, nome da pessoa, link com UTM e cupom aplicado.
- **Instagram**: peças no Canva (skill `nuvem-instagram-pecas`), colaboração entre @nuvemensino e @nuvemmedicina.
- **Alunos do curso** também recebem avisos (encontros, live); conte esses envios na cota do dia.

### 4. Acompanhar
- Balanço diário por script só de leitura (`prisma/_tmp-*.ts`): vendas por cupom, por dia e por `utm_campaign`/`utm_source`, inscritos na live, falhas no `EmailLog`.
- Se a oferta for prorrogada, mude **as duas coisas**: `fim`/`fimLabel` em `lib/ofertas.ts` e `expiresAt` do cupom no banco.
- Exceções individuais (reabrir o cupom por um dia para alguém) só com pedido da Ana; registre no relatório.

### 5. Fechar e relatar
Relatório para a Dra. Vera num documento Claude Docs, exportado em PDF. Estrutura que funcionou:
1. Resumo em números: matrículas, valor bruto, ticket médio, desconto concedido, forma de pagamento, pendências (boleto), cortesias, inscritos na live e quantos compraram.
2. Vendas por mês (mostra o efeito da campanha).
3. Quando as vendas aconteceram (antes e depois da live).
4. De onde vieram (por UTM).
5. Estratégias usadas (tabela).
6. Investimentos por canal e retorno por real investido.
7. Aprendizados.
8. Situação do curso (aulas, horas de vídeo, apostilas, flashcards, provas, AudioCast).

Cuidados no relatório:
- Matrícula paga ≠ inscrito. Cortesias e boletos pendentes ficam separados.
- `Payment.couponId` só existe a partir de julho/2026; antes disso, deduza o cupom pelo valor.
- AudioCast: confira o status do Mux (`audio.m4a`), não o campo `audioUrl`.
- Use o gasto real dos anúncios; se só houver o depósito ou o previsto, diga isso.
