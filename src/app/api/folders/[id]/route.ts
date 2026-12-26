import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { deleteFromImageKit } from "@/lib/imagekitServer";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await prisma.folder.findFirst({ where: { id, userId } });
  if (!existing) {
    return NextResponse.json({ error: "Folder not found" }, { status: 404 });
  }

  const body = await req.json();
  const updated = await prisma.folder.update({
    where: { id },
    data: {
      ...(body.name !== undefined ? { name: String(body.name).trim() } : {}),
      ...(body.color !== undefined ? { color: String(body.color) } : {}),
    },
  });

  return NextResponse.json(updated);
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await prisma.folder.findFirst({ where: { id, userId } });
  if (!existing) {
    return NextResponse.json({ error: "Folder not found" }, { status: 404 });
  }

  const deleteDocs = req.nextUrl.searchParams.get("deleteDocs") === "true";
  if (deleteDocs) {
    const folderDocs = await prisma.document.findMany({
      where: { folderId: id, userId },
      select: { id: true, mediaUrl: true },
    });
    await Promise.all(folderDocs.map((d) => deleteFromImageKit(d.mediaUrl)));
    await prisma.document.deleteMany({ where: { folderId: id, userId } });
  }

  await prisma.folder.delete({ where: { id } });
  return NextResponse.json({ ok: true, deletedDocs: deleteDocs });
}
