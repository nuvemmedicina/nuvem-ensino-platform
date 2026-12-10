import { Suspense } from "react";
import { Users as UsersIcon } from "lucide-react";
import { CabecalhoAdmin } from "@/components/admin/CabecalhoAdmin";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { UserFilters } from "./UserFilters";
import { UserList } from "./UserEditRow";
import { getTranslations } from "next-intl/server";

type Role = "STUDENT" | "INSTRUCTOR" | "EDITOR" | "ADMIN";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string; role?: string; acesso?: string }>;
};

const LIMITE = 200;

export default async function AdminUsuariosPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "admin.users" });
  const dateLocale = locale === "en" ? "en-US" : locale === "es" ? "es-ES" : "pt-BR";
  const fmt = new Intl.DateTimeFormat(dateLocale, { day: "2-digit", month: "2-digit", year: "numeric" });

  const { q = "", role = "ALL", acesso = "" } = await searchParams;
  const busca = q.trim();
  const semAcesso = acesso === "sem";
  // Sem senha e sem login social = conta criada mas inacessível
  const filtroSemAcesso = { passwordHash: null, accounts: { none: {} } };

  const where = {
    ...(busca && {
      OR: [
        { name:  { contains: busca, mode: "insensitive" as const } },
        { email: { contains: busca, mode: "insensitive" as const } },
        { phone: { contains: busca, mode: "insensitive" as const } },
      ],
    }),
    ...(!semAcesso && role && role !== "ALL" && { role: role as Role }),
    ...(semAcesso && filtroSemAcesso),
  };

  const session = await auth();
  const selfId = session?.user?.id ?? "";

  const [users, totals, totalSemAcesso] = await Promise.all([
    prisma.user.findMany({
      where,
      select: {
        id:            true,
        name:          true,
        email:         true,
        phone:         true,
        role:          true,
        emailVerified: true,
        createdAt:     true,
        passwordHash:  true,
        accounts:      { select: { provider: true } },
        _count: { select: { enrollments: true } },
      },
      orderBy: { createdAt: "desc" },
      take: LIMITE,
    }),
    prisma.user.groupBy({
      by: ["role"],
      _count: { _all: true },
    }),
    prisma.user.count({ where: filtroSemAcesso }),
  ]);

  const porPapel = (r: Role) => totals.find((tot) => tot.role === r)?._count._all ?? 0;
  const contagens = {
    ALL:        totals.reduce((s, tot) => s + tot._count._all, 0),
    STUDENT:    porPapel("STUDENT"),
    INSTRUCTOR: porPapel("INSTRUCTOR"),
    EDITOR:     porPapel("EDITOR"),
    ADMIN:      porPapel("ADMIN"),
    SEM_ACESSO: totalSemAcesso,
  };
  const filtrado = !!busca || role !== "ALL" || semAcesso;

  const lista = users.map((u) => ({
    id:            u.id,
    name:          u.name,
    email:         u.email,
    phone:         u.phone,
    role:          u.role as Role,
    emailVerified: !!u.emailVerified,
    hasAccess:     !!u.passwordHash || u.accounts.length > 0,
    google:        u.accounts.some((a) => a.provider === "google"),
    _count:        u._count,
    isSelf:        u.id === selfId,
    cadastro:      fmt.format(new Date(u.createdAt)),
  }));

  return (
    <div className="flex flex-col gap-5">
      <CabecalhoAdmin
        titulo={t("title")}
        subtitulo={`${contagens.ALL} ${contagens.ALL === 1 ? "usuário cadastrado" : "usuários cadastrados"}`}
        icone={UsersIcon}
      />

      <Suspense fallback={null}>
        <UserFilters contagens={contagens} />
      </Suspense>

      <p className="text-xs text-muted">
        {users.length === LIMITE
          ? t("limit200")
          : `${users.length === 1 ? t("countOne", { count: 1 }) : t("countPlural", { count: users.length })}${filtrado ? t("found") : t("registered")}`}
      </p>

      {users.length === 0 ? (
        <div className="bg-white rounded-2xl border border-border text-center text-muted py-12 px-4 text-sm">{t("none")}</div>
      ) : (
        <UserList users={lista} />
      )}
    </div>
  );
}
