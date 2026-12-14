import { NextRequest } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { renderToBuffer } from "@react-pdf/renderer";
import { CertificatePDF } from "@/components/CertificatePDF";
import QRCode from "qrcode";
import fs from "fs";
import path from "path";
import { APP_URL } from "@/lib/appUrl";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

/** Lê um arquivo da pasta public/assinaturas e retorna data URI base64, ou undefined. */
function loadSignature(filename: string): string | undefined {
  try {
    const filePath = path.join(process.cwd(), "public", "assinaturas", filename);
    if (!fs.existsSync(filePath)) return undefined;
    const buffer = fs.readFileSync(filePath);
    const ext = path.extname(filename).slice(1).toLowerCase();
    const mime = ext === "png" ? "image/png" : "image/jpeg";
    return `data:${mime};base64,${buffer.toString("base64")}`;
  } catch {
    return undefined;
  }
}

/** Lê um arquivo diretamente da pasta public/ e retorna data URI base64, ou undefined. */
function loadPublicImage(filename: string): string | undefined {
  try {
    const filePath = path.join(process.cwd(), "public", filename);
    if (!fs.existsSync(filePath)) return undefined;
    const buffer = fs.readFileSync(filePath);
    const ext = path.extname(filename).slice(1).toLowerCase();
    const mime = ext === "png" ? "image/png" : "image/jpeg";
    return `data:${mime};base64,${buffer.toString("base64")}`;
  } catch {
    return undefined;
  }
}

export async function GET(req: NextRequest, { params }: Props) {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Não autenticado" }, { status: 401 });
  }

  const { id } = await params;

  const cert = await prisma.certificate.findUnique({
    where: { id },
    include: {
      user: { select: { name: true } },
      enrollment: {
        include: {
          course: {
            select: {
              title: true,
              hours: true,
              shortDesc: true,
              instructor: {
                select: {
                  id: true,
                  userId: true,
                  user: { select: { name: true, email: true } },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!cert) {
    return Response.json({ error: "Certificado não encontrado" }, { status: 404 });
  }

  if (cert.userId !== session.user.id) {
    return Response.json({ error: "Não autorizado" }, { status: 403 });
  }

  // ── Assinatura do instrutor ──────────────────────────────────────────────
  const instructorUserId = cert.enrollment.course.instructor?.userId;
  const instructorSignature =
    (instructorUserId && loadSignature(`${instructorUserId}.png`)) ||
    (instructorUserId && loadSignature(`${instructorUserId}.jpg`)) ||
    undefined;

  // ── Assinatura da Responsável Técnica ───────────────────────────────────────
  const directorSignature =
    loadSignature("vera-angelo.png") ||
    loadSignature("vera-angelo.jpg") ||
    undefined;

  // Quando o instrutor é a própria Dra. Vera, exibe só uma assinatura.
  // Pelo id do cadastro de instrutora, não pelo e-mail: o e-mail esperado
  // (vera.angelo@nuvemensino.com.br) não é o da conta dela, e todos os
  // certificados dos cursos da Dra. Vera saíam com o bloco dela repetido.
  const VERA_INSTRUCTOR_ID = "cmp5k8bwg0004lk8nx8hx1kb1";
  const isInstructorDirector = cert.enrollment.course.instructor?.id === VERA_INSTRUCTOR_ID;

  // ── Selo ISO 9001 ────────────────────────────────────────────────────────
  const isoSeal =
    loadPublicImage("selo-iso-9001.png") ||
    loadPublicImage("selo-iso-9001.jpg") ||
    loadPublicImage("selo-iso9001.png") ||
    loadPublicImage("selo-iso9001.jpg") ||
    undefined;

  // ── Logo oficial ─────────────────────────────────────────────────────────
  const logoUri =
    loadPublicImage("logo.png") ||
    loadPublicImage("logo.svg") ||
    undefined;

  // ── Fundo padrão (public/fundos/certificado.png) ─────────────────────────
  const backgroundUri = loadPublicImage("fundos/certificado.png") || undefined;

  // ── QR Code — aponta para /verificar com o código do certificado ─────────
  const codeDisplay = cert.code.slice(0, 16).toUpperCase();
  const verifyUrl = `${APP_URL}/verificar?codigo=${codeDisplay}`;
  let qrCodeDataUri: string | undefined;
  try {
    qrCodeDataUri = await QRCode.toDataURL(verifyUrl, {
      width: 160,
      margin: 1,
      color: {
        dark: "#00475e",   // teal (igual à paleta do certificado)
        light: "#ffffff00", // transparente, para não fazer caixa sobre o fundo
      },
    });
  } catch {
    // QR code não gerado — não bloqueia o PDF
    qrCodeDataUri = undefined;
  }

  // ── Gera o PDF ───────────────────────────────────────────────────────────
  const buffer = await renderToBuffer(
    CertificatePDF({
      studentName:         cert.user.name ?? "Participante",
      courseTitle:         cert.enrollment.course.title,
      hours:               cert.enrollment.course.hours,
      instructorName:      cert.enrollment.course.instructor?.user.name ?? "NU.V.E.M Ensino",
      issueDate:           cert.issueDate,
      code:                cert.code,
      courseDescription:   cert.enrollment.course.shortDesc ?? undefined,
      qrCodeDataUri,
      instructorSignature,
      directorSignature,
      isInstructorDirector,
      isoSeal,
      logoUri,
      backgroundUri,
    })
  );

  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type":        "application/pdf",
      "Content-Disposition": `attachment; filename="certificado-nuvem-ensino-${cert.code.slice(0, 8)}.pdf"`,
      "Cache-Control":       "no-store",
    },
  });
}
