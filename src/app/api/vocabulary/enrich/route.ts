import { NextResponse } from "next/server";
import { enrichVocabularyBatch } from "@/features/vocabulary/actions";
import { requireSession } from "@/lib/auth/server";
import { prisma } from "@/lib/db/prisma";

export async function POST(request: Request) {
  const session = await requireSession();
  const payload = (await request.json().catch(() => ({}))) as { sourceId?: unknown };
  const sourceId = typeof payload.sourceId === "string" ? payload.sourceId : undefined;
  if (sourceId) {
    const source = await prisma.vocabularySource.findFirst({ select: { id: true }, where: { id: sourceId, userId: session.userId } });
    if (!source) return NextResponse.json({ error: "Source not found" }, { status: 404 });
  }
  return NextResponse.json(await enrichVocabularyBatch(session.userId, sourceId, 8));
}
