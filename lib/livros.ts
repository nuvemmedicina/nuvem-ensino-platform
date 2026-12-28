// Livros da Dra. Vera Ângelo, usados em /livros e na página inicial. Títulos,
// autoria e links reais da Editora Rubio (nomes próprios, não são traduzidos).

// Linha de papel embaixo do título: "organizer" vira Organizadora/Editor e
// "coauthors" vira "com Fulano e Beltrano", ambos traduzidos por idioma (os
// nomes ficam como estão). "coverTitle" encurta o título no texto alternativo
// da capa quando o título completo tem subtítulo.
export type Book = {
  title: string;
  coverTitle?: string;
  organizer?: boolean;
  coauthors?: string[];
  href: string;
  solo: boolean;
  cover?: string;
};

// Ordem: do mais recente para o mais antigo dentro de cada seção.
export const books: Book[] = [
  {
    title: "Testes Respiratórios em Gastrenterologia: Hidrogênio, Metano e Helicobacter Pylori",
    href: "https://rubio.com.br/livro/a62312/9786588340974/testes-respiratorios-em-gastrenterologia-hidrogenio-metano-e-helicobacter-pylori.html",
    cover: "/books/testes-respiratorios-h2-ch4-hp.jpg",
    solo: true,
  },
  {
    title: "Perguntas e Respostas Comentadas de Gastrenterologia Clínica e Hepatologia",
    href: "https://rubio.com.br/livro/a62313/9786588340998/perguntas-e-respostas-comentadas-de-gastrenterologia-clinica-e-hepatologia.html",
    cover: "/books/perguntas-e-respostas-comentadas.jpg",
    solo: true,
  },
  {
    title: "Gastrenterologia no Dia a Dia",
    href: "https://www.rubio.com.br/livro/a60505/9786588340615/gastrenterologia-no-dia-a-dia.html",
    cover: "/books/gastrenterologia-no-dia-a-dia.jpg",
    solo: true,
  },
  {
    title: "Intolerâncias & Alergias Alimentares: da fisiopatologia à prática clínica",
    coverTitle: "Intolerâncias & Alergias Alimentares",
    organizer: true,
    coauthors: ["Ilanna Marques"],
    href: "https://editorarubio.com.br/intolerancias",
    cover: "/books/intolerancias-alergias-alimentares.jpg",
    solo: false,
  },
  {
    title: "Métodos Diagnósticos em Doenças Funcionais e Motilidade Digestiva do Núcleo de Fisiologia Gastrintestinal",
    coauthors: ["Paulo José Pereira de Campos Carvalho", "Nayara Salgado Carvalho"],
    href: "https://rubio.com.br/livro/c58906/9786588340844/metodos-diagnosticos-em-doencas-funcionais-e-motilidade-digestiva-do-nucleo-de-fisiologia-gastrintes.html",
    cover: "/books/metodos-diagnosticos-doencas-funcionais.jpg",
    solo: false,
  },
  {
    title: "Doenças Funcionais na Gastrenterologia",
    organizer: true,
    href: "https://rubio.com.br/livro/a61637/9786588340783/doencas-funcionais-na-gastrenterologia.html",
    cover: "/books/doencas-funcionais-na-gastrenterologia.jpg",
    solo: false,
  },
  {
    title: "Manual de Terapêutica em Gastrenterologia e Hepatologia Pediátrica",
    coauthors: ["Ana Daniela Izoton de Sadovsky"],
    href: "https://www.rubio.com.br/livro/s31420/9786588340318/manual-de-terapeutica-em-gastrenterologia-e-hepatologia-pediatrica.html",
    cover: "/books/manual-terapeutica-pediatrica.jpg",
    solo: false,
  },
  {
    title: "Manual de Terapêutica em Gastroenterologia e Hepatologia",
    organizer: true,
    href: "https://www.rubio.com.br/livro/a57877/9786588340240/manual-de-terapeutica-em-gastroenterologia-e-hepatologia.html",
    cover: "/books/manual-terapeutica-gastroenterologia-hepatologia.jpg",
    solo: false,
  },
  {
    title: "Casos Comentados de Gastrenterologia e Hepatologia",
    organizer: true,
    href: "https://rubio.com.br/livro/a57235/9786588340028/casos-comentados-de-gastrenterologia-e-hepatologia.html",
    cover: "/books/casos-comentados-gastroenterologia-hepatologia.jpg",
    solo: false,
  },
];
