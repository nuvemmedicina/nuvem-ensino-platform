import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { Radio } from "lucide-react";
import { CabecalhoAdmin } from "@/components/admin/CabecalhoAdmin";
import LiveSessionList from "./LiveSessionList";
import { getTranslations } from "next-intl/server";

export default async function AulasAoVivoPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "admin.liveSessions" });

  const session = await auth();
  if (session?.user?.role !== "ADMIN" && session?.user?.role !== "EDITOR") redirect("/dashboard");

  const [courses, liveSessions] = await Promise.all([
    prisma.course.findMany({
      where: { status: "PUBLISHED" },
      select: { id: true, title: true, slug: true },
      orderBy: { title: "asc" },
    }),
    prisma.liveSession.findMany({
      include: { course: { select: { title: true, slug: true } } },
      orderBy: { startAt: "asc" },
    }),
  ]);

  const agora = new Date();
  const passadas = liveSessions.filter((s) => s.endAt <= agora);

  return (
    <div className="max-w-5xl flex flex-col gap-5">
      <CabecalhoAdmin
        titulo={t("title")}
        subtitulo={t("subtitle")}
        icone={Radio}
        destaques={[
          { rotulo: "próximas", valor: liveSessions.length - passadas.length, tom: "ok" },
          { rotulo: "realizadas", valor: passadas.length },
        ]}
      />
      <LiveSessionList sessions={liveSessions} courses={courses} agora={agora.toISOString()} />
    </div>
  );
}
