import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Clean up orphaned tags that no longer belong to any document
    await prisma.tag.deleteMany({
      where: { userId, documents: { none: {} } },
    });

    const tags = await prisma.tag.findMany({
      where: { userId, documents: { some: {} } },
      include: { _count: { select: { documents: true } } },
      orderBy: { name: "asc" },
    });

    return NextResponse.json(tags);
  } catch (err) {
    console.error("[GET /api/tags]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Database error" },
      { status: 500 }
    );
  }
}
