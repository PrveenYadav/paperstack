import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { DocType } from "@prisma/client";

export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const items = Array.isArray(body) ? body : body.documents;

  if (!Array.isArray(items)) {
    return NextResponse.json(
      { error: "Invalid backup format: expected an array of documents" },
      { status: 400 }
    );
  }

  const validTypes = new Set([
    "MARKDOWN",
    "HTML",
    "RICHTEXT",
    "PDF",
    "SHEET",
    "SLIDE",
    "IMAGE",
    "PAGE",
    "CANVAS",
    "CODE",
  ]);

  const created = await prisma.document.createMany({
    data: items.map((item: Record<string, unknown>) => {
      const rawType = String(item.type || "MARKDOWN").toUpperCase();
      const type: DocType = validTypes.has(rawType)
        ? (rawType as DocType)
        : "MARKDOWN";
      return {
        userId,
        title: String(item.title || "Imported document"),
        description: String(item.desc || item.description || ""),
        type,
        content: String(item.content || ""),
        pdfData: item.pdfData ? String(item.pdfData) : null,
        favorite: Boolean(item.favorite),
      };
    }),
  });

  return NextResponse.json({ imported: created.count }, { status: 201 });
}
