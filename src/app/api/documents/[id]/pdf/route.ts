import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { userId } = await auth();
  if (!userId) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const { id } = await context.params;
  const doc = await prisma.document.findFirst({
    where: { id, userId },
    select: { pdfData: true },
  });

  if (!doc?.pdfData) {
    return new NextResponse("PDF not found", { status: 404 });
  }

  const base64 = doc.pdfData.includes(",")
    ? doc.pdfData.split(",")[1]
    : doc.pdfData;
  const buffer = Buffer.from(base64, "base64");

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": "inline",
      "Cache-Control": "private, max-age=3600",
    },
  });
}
