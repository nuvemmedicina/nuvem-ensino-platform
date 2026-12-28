import { setRequestLocale } from "next-intl/server";
import Menu from "@/components/site/Menu";
import Rodape from "@/components/site/Rodape";
import { cursosDoMenu } from "@/lib/cursosDoMenu";
import "@/components/site/site.css";

export default async function PublicLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  // O Next monta os layouts em paralelo, então o setRequestLocale do layout
  // raiz pode não ter rodado quando o rodapé pede as traduções. Sem o idioma
  // informado aqui, o next-intl lê os cabeçalhos e todas as páginas públicas
  // deixam de sair do cache.
  const { locale } = await params;
  setRequestLocale(locale);
  const cursos = await cursosDoMenu(locale);

  return (
    <div className="site-publico flex flex-col min-h-full bg-background">
      <Menu cursos={cursos} />
      <main className="flex-1">{children}</main>
      <Rodape locale={locale} cursos={cursos} />
    </div>
  );
}
