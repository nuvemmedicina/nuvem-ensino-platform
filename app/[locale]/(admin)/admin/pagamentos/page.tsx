import { prisma } from "@/lib/prisma";
import { PagamentosClient } from "./PagamentosClient";

export default async function AdminPagamentosPage() {
  const payments = await prisma.payment.findMany({
    orderBy: { createdAt: "desc" },
    take: 300,
    include: {
      enrollment: {
        include: {
          user: { select: { email: true, name: true } },
          course: { select: { title: true } },
        },
      },
    },
  });

  // Código do cupom de cada pagamento (Payment.couponId não tem relação no schema).
  const couponIds = [...new Set(payments.map((p) => p.couponId).filter((id): id is string => !!id))];
  const cupons = couponIds.length
    ? await prisma.coupon.findMany({ where: { id: { in: couponIds } }, select: { id: true, code: true } })
    : [];
  const codigoCupom = new Map(cupons.map((c) => [c.id, c.code]));

  const rows = payments.map((p) => ({
    id: p.id,
    asaasId: p.asaasPaymentId ?? null,
    paymentStatus: p.status as string,
    enrollmentStatus: p.enrollment.status as string,
    enrollmentId: p.enrollmentId,
    amount: Number(p.amount),
    method: p.method as string,
    paidAt: p.paidAt?.toISOString() ?? null,
    createdAt: p.createdAt.toISOString(),
    email: p.enrollment.user.email,
    userName: p.enrollment.user.name ?? "",
    course: p.enrollment.course.title,
    nfseStatus: p.nfseStatus,
    nfseNumber: p.nfseNumber,
    nfsePdfUrl: p.nfsePdfUrl,
    nfseMotivo: p.nfseMotivo,
    cupom: p.couponId ? (codigoCupom.get(p.couponId) ?? null) : null,
    pontosUsados: p.pontosUsados ?? 0,
    divergent:
      p.status === "PAID" &&
      p.enrollment.status !== "ACTIVE" &&
      p.enrollment.status !== "COMPLETED",
  }));

  const divergent = rows.filter((r) => r.divergent).length;

  return <PagamentosClient rows={rows} divergent={divergent} />;
}
