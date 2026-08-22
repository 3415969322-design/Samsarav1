"use server";

import { z } from "zod";
import { pythonMissions, isPythonMissionId } from "@/features/python-lab/missions";
import { normalizePythonProgress } from "@/features/python-lab/progress";
import type {
  PythonCapability,
  PythonMissionId,
} from "@/features/python-lab/types";
import { requireSession } from "@/lib/auth/server";
import { prisma } from "@/lib/db/prisma";

const payloadSchema = z.object({
  codeByMission: z.record(z.string(), z.string().max(20_000)),
  completedMissionIds: z.array(z.string()).max(5),
  currentMissionId: z.string(),
  unlockedCapabilities: z.array(z.string()).max(5),
});
const validCapabilities = new Set<PythonCapability>(
  pythonMissions.map((mission) => mission.capability),
);

export async function savePythonLabProgressAction(input: unknown) {
  const session = await requireSession();
  const parsed = payloadSchema.safeParse(input);
  if (!parsed.success || !isPythonMissionId(parsed.data.currentMissionId)) {
    return { ok: false as const, error: "invalid-progress" };
  }

  const codeByMission = Object.fromEntries(
    Object.entries(parsed.data.codeByMission).filter(
      (entry): entry is [PythonMissionId, string] => isPythonMissionId(entry[0]),
    ),
  );
  const normalized = normalizePythonProgress({
    codeByMission,
    completedMissionIds: parsed.data.completedMissionIds,
    currentMissionId: parsed.data.currentMissionId,
    unlockedCapabilities: parsed.data.unlockedCapabilities.filter((capability) =>
      validCapabilities.has(capability as PythonCapability),
    ),
  });

  await prisma.pythonLabProgress.upsert({
    create: { ...normalized, userId: session.userId },
    update: normalized,
    where: { userId: session.userId },
  });

  return { ok: true as const };
}
