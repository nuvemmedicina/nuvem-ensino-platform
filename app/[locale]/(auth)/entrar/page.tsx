"use client";

import { useState, useTransition } from "react";
import { signIn } from "next-auth/react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { destinoSeguro } from "@/lib/destinoSeguro";
import { useParametro, usePronto } from "@/lib/useParametro";

export default function EntrarPage() {
  const t = useTranslations("auth.login");
  const tSenha = useTranslations("auth.forgotPassword");
  const tVer = useTranslations("auth.register");
  const callbackUrl = destinoSeguro(useParametro("callbackUrl"));
  const errorParam = useParametro("error");
  const pronto = usePronto();

  const [showPassword, setShowPassword] = useState(false);
  const [erroDoEnvio, setError] = useState<string | null>(null);
  // Antes da primeira tentativa nesta tela, vale o erro que veio no endereço
  const error = erroDoEnvio ?? (errorParam === "CredentialsSignin" ? t("error") : "");
  const [isPending, startTransition] = useTransition();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const form = new FormData(e.currentTarget);

    startTransition(async () => {
      const result = await signIn("credentials", {
        email: form.get("email") as string,
        password: form.get("password") as string,
        redirect: false,
      });

      if (result?.error) {
        setError(t("error"));
      } else {
        window.location.href = callbackUrl;
      }
    });
  }

  async function handleGoogle() {
    await signIn("google", { callbackUrl });
  }

  return (
    <div>
      <h1 className="font-serif text-3xl font-light text-foreground mb-1">{t("title")}</h1>
      <p className="font-sans text-sm text-muted mb-8">{t("subtitle")}</p>

      {/* Google */}
      <button
        type="button"
        onClick={handleGoogle}
        disabled={!pronto}
        className="w-full flex items-center justify-center gap-3 font-sans text-sm font-semibold px-4 py-3 rounded-xl border border-border text-foreground hover:border-primary/40 hover:bg-background transition-all mb-5"
      >
        <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden>
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
        </svg>
        {t("googleButton")}
      </button>

      <div className="flex items-center gap-3 mb-5">
        <div className="flex-1 h-px bg-border" />
        <span className="font-sans text-xs text-muted">{t("or")}</span>
        <div className="flex-1 h-px bg-border" />
      </div>

      <form method="post" onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="email" className="font-sans text-xs font-semibold text-foreground/70">
            {t("emailLabel")}
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder={t("emailPlaceholder")}
            className="w-full px-4 py-3 rounded-xl bg-white border border-border text-foreground placeholder:text-muted/50 text-sm focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/10 transition-all"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="password" className="font-sans text-xs font-semibold text-foreground/70">
              {t("passwordLabel")}
            </label>
            <Link href="/esqueci-senha" className="font-sans text-xs text-primary hover:text-primary/80 transition-colors">
              {tSenha("title")}
            </Link>
          </div>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              required
              autoComplete="current-password"
              placeholder="••••••••"
              className="w-full px-4 py-3 pr-11 rounded-xl bg-white border border-border text-foreground placeholder:text-muted/40 text-sm focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/10 transition-all"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-foreground transition-colors"
              aria-label={tVer("showPassword")}
              aria-pressed={showPassword}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {error && (
          <p role="alert" className="font-sans text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={!pronto || isPending}
          aria-busy={isPending}
          className="w-full flex items-center justify-center gap-2 font-sans text-sm font-semibold px-4 py-3 rounded-xl bg-primary text-white hover:bg-primary/90 aria-busy:opacity-60 transition-colors mt-1"
        >
          {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
          {t("submitButton")}
        </button>
      </form>

      <p className="font-sans text-sm text-muted text-center mt-7">
        {t("noAccount")}{" "}
        <Link href={callbackUrl === "/dashboard" ? "/cadastro" : { pathname: "/cadastro", query: { callbackUrl } }} className="font-semibold text-primary hover:text-primary/80 transition-colors">
          {t("createAccount")}
        </Link>
      </p>
    </div>
  );
}
