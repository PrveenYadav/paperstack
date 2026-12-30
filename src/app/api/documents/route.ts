import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { ensureStarterDocuments } from "@/lib/seed";
import { DocType, Prisma } from "@prisma/client";

export async function GET(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await ensureStarterDocuments(userId);

    const { searchParams } = req.nextUrl;
    const type = searchParams.get("type");
    const favorite = searchParams.get("favorite");
    const folderId = searchParams.get("folderId");
    const tag = searchParams.get("tag");
    const q = searchParams.get("q")?.trim();

    const where: Prisma.DocumentWhereInput = { userId };

    if (
      type &&
      ["MARKDOWN", "HTML", "RICHTEXT", "PDF", "SHEET", "SLIDE", "IMAGE", "PAGE", "CANVAS", "CODE"].includes(
        type.toUpperCase()
      )
    ) {
      where.type = type.toUpperCase() as DocType;
    }
    if (favorite === "true") {
      where.favorite = true;
    }
    if (folderId) {
      where.folderId = folderId === "none" ? null : folderId;
    }
    if (tag) {
      where.tags = { some: { tag: { name: tag, userId } } };
    }
    if (q) {
      where.OR = [
        { title: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
        { content: { contains: q, mode: "insensitive" } },
      ];
    }

    const documents = await prisma.document.findMany({
      where,
      select: {
        id: true,
        userId: true,
        title: true,
        description: true,
        type: true,
        content: true,
        mediaUrl: true,
        favorite: true,
        isPublic: true,
        shareId: true,
        folderId: true,
        folder: { select: { id: true, name: true, color: true } },
        tags: { select: { tag: { select: { id: true, name: true } } } },
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { updatedAt: "desc" },
    });

    return NextResponse.json(documents, {
      headers: {
        "Cache-Control": "private, max-age=10, stale-while-revalidate=60",
      },
    });
  } catch (err) {
    console.error("[GET /api/documents]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Database error" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const rawType = String(body.type || "MARKDOWN").toUpperCase();
  const type: DocType = [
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
  ].includes(rawType)
    ? (rawType as DocType)
    : "MARKDOWN";

  const title = String(body.title || "Untitled document").trim() || "Untitled document";
  const description = String(body.description || "").trim();
  const content = String(body.content ?? "");
  const pdfData = body.pdfData ? String(body.pdfData) : null;
  const mediaUrl = body.mediaUrl ? String(body.mediaUrl) : null;
  const folderId = body.folderId ? String(body.folderId) : null;
  const tagNames: string[] = Array.isArray(body.tags)
    ? body.tags.map((t: unknown) => String(t).trim()).filter(Boolean)
    : [];

  if (folderId) {
    const folder = await prisma.folder.findFirst({
      where: { id: folderId, userId },
    });
    if (!folder) {
      return NextResponse.json({ error: "Folder not found" }, { status: 404 });
    }
  }

  const created = await prisma.document.create({
    data: {
      userId,
      title,
      description,
      type,
      content,
      pdfData,
      mediaUrl,
      favorite: Boolean(body.favorite),
      folderId,
      tags: tagNames.length
        ? {
            create: await Promise.all(
              tagNames.map(async (name) => {
                const tag = await prisma.tag.upsert({
                  where: { userId_name: { userId, name } },
                  update: {},
                  create: { userId, name },
                });
                return { tagId: tag.id };
              })
            ),
          }
        : undefined,
    },
    include: {
      folder: { select: { id: true, name: true, color: true } },
      tags: { select: { tag: { select: { id: true, name: true } } } },
    },
  });

  return NextResponse.json(created, { status: 201 });
}
