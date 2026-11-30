import { MetadataRoute } from "next";
import { APP_URL } from "@/lib/appUrl";

/**
 * Áreas privadas ou transacionais, fora do índice em todos os idiomas.
 * `/instrutor$` e `/instrutor/` bloqueiam o painel do instrutor sem pegar a
 * página pública `/instrutores`.
 */
const PRIVADAS = [
  // Área do aluno, do administrador e do instrutor
  "/dashboard/",
  "/en/dashboard/",
  "/es/dashboard/",
  "/admin/",
  "/en/admin/",
  "/es/admin/",
  "/instrutor$",
  "/instrutor/",
  "/en/instrutor$",
  "/en/instrutor/",
  "/es/instrutor$",
  "/es/instrutor/",
  // Rotas de API
  "/api/",
  // Entrar e cadastro: não acrescentam nada à busca
  "/entrar",
  "/en/login",
  "/es/entrar",
  "/cadastro",
  "/en/register",
  "/es/registro",
  "/esqueci-senha",
  "/en/forgot-password",
  "/es/olvide-contrasena",
  // Pagamento (transacional)
  "/checkout/",
  "/en/checkout/",
  "/es/checkout/",
];

/**
 * Buscadores e assistentes de IA citados nominalmente. Um grupo próprio
 * substitui o grupo "*" para aquele robô, por isso cada um repete a lista de
 * áreas privadas.
 */
const ROBOS = [
  "Googlebot",
  "Bingbot",
  "Google-Extended",
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Applebot",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVADAS },
      ...ROBOS.map((userAgent) => ({ userAgent, allow: "/", disallow: PRIVADAS })),
    ],
    sitemap: `${APP_URL}/sitemap.xml`,
    host: APP_URL,
  };
}
