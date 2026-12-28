import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { prisma } from "@/lib/prisma";
import Carrossel from "./Carrossel";

/**
 * As duas sócias fundadoras ficam fixas e maiores; todos os outros correm num
 * carrossel embaixo, na ordem definida no admin (displayOrder).
 */
export default async function Professores({ locale }: { locale: string }) {
  const [t, professores] = await Promise.all([
    getTranslations({ locale, namespace: "home" }),
    prisma.instructor.findMany({
      select: {
        slug: true, title: true, crm: true, rqe: true, photoUrl: true,
        user: { select: { name: true, image: true } },
      },
      orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
    }),
  ]);
  if (professores.length === 0) return null;

  const ficha = (p: (typeof professores)[number], tamanho: string) => {
    const foto = p.photoUrl ?? p.user.image;
    const registro = [p.crm, p.rqe].flatMap((r) => r?.split(" · ") ?? []).map((r) => r.trim());
    return (
      <li key={p.slug}>
        <div className="in-foto">
          {foto && <Image src={foto} alt={p.user.name ?? ""} fill sizes={tamanho} />}
        </div>
        <div>
          <h3>{p.user.name}</h3>
          {/* O ponto que separa os cargos não começa a linha */}
          {p.title && <p>{p.title.replace(/ · /g, "\u00a0· ")}</p>}
          {registro.length > 0 && <p className="in-registro">{registro.map((r) => <span key={r}>{r}</span>)}</p>}
        </div>
      </li>
    );
  };
  const fundadoras = professores.slice(0, 2);
  const demais = professores.slice(2);

  return (
    <section className="in-parte in-professores">
      <div className="in-caixa">
        <div className="in-cabeca">
          <h2>{t("instructors.title")}</h2>
          <Link href="/instrutores" className="in-link">{t("instructors.viewProfiles")}</Link>
        </div>
        <ul>{fundadoras.map((p) => ficha(p, "(min-width: 1000px) 260px, 50vw"))}</ul>
        {demais.length > 0 && (
          <Carrossel rotulo={t("instructors.title")} anterior={t("instructors.previous")} proximo={t("instructors.next")}>
            <ul>{demais.map((p) => ficha(p, "128px"))}</ul>
          </Carrossel>
        )}
      </div>
    </section>
  );
}
