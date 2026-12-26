import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { deleteFromImageKit } from "@/lib/imagekitServer";
import { randomUUID } from "crypto";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const doc = await prisma.document.findFirst({
    where: { id, userId },
    include: {
      folder: { select: { id: true, name: true, color: true } },
      tags: { select: { tag: { select: { id: true, name: true } } } },
    },
  });

  if (!doc) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  return NextResponse.json(doc);
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await prisma.document.findFirst({
    where: { id, userId },
  });

  if (!existing) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  const body = await req.json();

  let nextShareId = existing.shareId;
  let nextIsPublic = existing.isPublic;
  if (typeof body.isPublic === "boolean") {
    nextIsPublic = body.isPublic;
    if (nextIsPublic && !nextShareId) {
      nextShareId = randomUUID().slice(0, 12);
    }
  }

  if (body.folderId !== undefined && body.folderId !== null) {
    const folder = await prisma.folder.findFirst({
      where: { id: String(body.folderId), userId },
    });
    if (!folder) {
      return NextResponse.json({ error: "Folder not found" }, { status: 404 });
    }
  }

  if (Array.isArray(body.tags)) {
    const tagNames: string[] = body.tags
      .map((t: unknown) => String(t).trim())
      .filter(Boolean);

    await prisma.documentTag.deleteMany({ where: { documentId: id } });

    if (tagNames.length > 0) {
      const tagRecords = await Promise.all(
        tagNames.map((name) =>
          prisma.tag.upsert({
            where: { userId_name: { userId, name } },
            update: {},
            create: { userId, name },
          })
        )
      );
      await prisma.documentTag.createMany({
        data: tagRecords.map((t) => ({ documentId: id, tagId: t.id })),
        skipDuplicates: true,
      });
    }
  }

  const updated = await prisma.document.update({
    where: { id },
    data: {
      ...(body.title !== undefined ? { title: String(body.title) } : {}),
      ...(body.description !== undefined
        ? { description: String(body.description) }
        : {}),
      ...(body.content !== undefined ? { content: String(body.content) } : {}),
      ...(body.pdfData !== undefined
        ? { pdfData: body.pdfData ? String(body.pdfData) : null }
        : {}),
      ...(body.mediaUrl !== undefined
        ? { mediaUrl: body.mediaUrl ? String(body.mediaUrl) : null }
        : {}),
      ...(typeof body.favorite === "boolean"
        ? { favorite: body.favorite }
        : {}),
      ...(body.folderId !== undefined
        ? { folderId: body.folderId ? String(body.folderId) : null }
        : {}),
      isPublic: nextIsPublic,
      shareId: nextShareId,
    },
    include: {
      folder: { select: { id: true, name: true, color: true } },
      tags: { select: { tag: { select: { id: true, name: true } } } },
    },
  });

  return NextResponse.json(updated);
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await prisma.document.findFirst({
    where: { id, userId },
  });

  if (!existing) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  await deleteFromImageKit(existing.mediaUrl);
  await prisma.document.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
