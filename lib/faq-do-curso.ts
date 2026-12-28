export type Pergunta = { q: string; a: string };

/** Perguntas mostradas quando o curso não tem as suas próprias (Course.faqJson). */
const PRESENCIAL: Pergunta[] = [
  {
    q: "O material do curso é entregue na hora?",
    a: "Sim! Todo o material didático — apostilas, protocolos e referências bibliográficas — é entregue presencialmente no dia do curso. Você sai com tudo em mãos.",
  },
  {
    q: "O curso é totalmente prático?",
    a: "Sim. Nossos cursos Hands-On são focados na prática clínica, com estações de treinamento supervisionadas por especialistas. A teoria é apresentada de forma objetiva para embasar a prática.",
  },
  {
    q: "Preciso ter experiência prévia para participar?",
    a: "Não é obrigatório. O curso é estruturado para atender desde profissionais iniciantes até experientes. O conteúdo é adaptado ao nível do grupo.",
  },
  {
    q: "Receberei certificado de conclusão?",
    a: "Sim. O certificado é emitido pela Faculdade FACOP, credenciada pelo MEC, com carga horária especificada. Você receberá por e-mail após o curso.",
  },
  {
    q: "Sou aluno Nuvem. Como consigo meu desconto?",
    a: "Alunos com matrícula ativa em outro curso da NU.V.E.M têm desconto especial. Entre em contato pelo WhatsApp para receber seu cupom personalizado.",
  },
  {
    q: "Como funciona o credenciamento no dia do evento?",
    a: "O credenciamento é feito na recepção do local a partir do horário indicado na confirmação de inscrição. Apresente seu documento de identidade e o comprovante de inscrição.",
  },
];

const ONLINE: Pergunta[] = [
  {
    q: "Terei acesso permanente às aulas após a exibição de cada módulo?",
    a: "Sim! Após a liberação de cada módulo, você tem acesso permanente a todas as aulas. Assista quantas vezes quiser, no horário que preferir.",
  },
  {
    q: "Os módulos são liberados todos de uma vez ou em datas diferentes?",
    a: "Os módulos seguem um calendário de liberação progressiva (drip content). Cada módulo é disponibilizado na data programada, para que você acompanhe o conteúdo de forma estruturada. Após liberado, permanece acessível para sempre.",
  },
  {
    q: "Posso assistir às aulas em qualquer horário?",
    a: "Sim. Todo o conteúdo é 100% assíncrono e fica disponível 24h por dia. Você estuda no seu ritmo, sem horário fixo.",
  },
  {
    q: "Haverá material de apoio ou apostilas?",
    a: "Sim. Materiais complementares são disponibilizados dentro da plataforma ao longo do curso.",
  },
  {
    q: "Sou aluno Nuvem. Como consigo meu desconto?",
    a: "Alunos com matrícula ativa em outro curso da NU.V.E.M têm desconto especial. Entre em contato pelo WhatsApp para receber seu cupom personalizado.",
  },
  {
    q: "Não consigo acessar minha conta ou redefinir a senha. O que faço?",
    a: "Clique em 'Esqueci minha senha' na tela de login. O e-mail de redefinição pode cair no spam — verifique essa pasta. Se o problema persistir, fale conosco pelo WhatsApp.",
  },
];

export function perguntasDoCurso(curso: { faqJson: string | null; category: string }): Pergunta[] {
  if (curso.faqJson) return JSON.parse(curso.faqJson) as Pergunta[];
  return curso.category === "ONLINE" ? ONLINE : PRESENCIAL;
}
