import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";
import { prisma } from "@/lib/prisma";

// Imagem da prévia de link (WhatsApp, Facebook, LinkedIn…) de cada curso.
// As capas originais chegam a 2,6 MB em PNG, e o WhatsApp não mostra imagem
// acima de ~300 KB. Aqui a capa sai em JPG 1200×630, bem abaixo disso.
// A URL leva ?v=<arquivo da capa>, então trocar a capa gera um endereço novo
// e o cache da CDN pode ser longo.

const LARGURA = 1200;
const ALTURA = 630;

export async function GET(_req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const course = await prisma.course.findFirst({
    where: { slug, status: "PUBLISHED" },
    select: { thumbnailUrl: true },
  });
  if (!course?.thumbnailUrl) return new NextResponse("Not found", { status: 404 });

  const original = await fetch(course.thumbnailUrl);
  if (!original.ok) return new NextResponse("Not found", { status: 404 });

  const jpg = await sharp(Buffer.from(await original.arrayBuffer()))
    .resize(LARGURA, ALTURA, { fit: "cover", position: "attention" })
    .jpeg({ quality: 80, mozjpeg: true })
    .toBuffer();

  return new NextResponse(new Uint8Array(jpg), {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "public, max-age=86400, s-maxage=2592000, stale-while-revalidate=86400",
    },
  });
}
