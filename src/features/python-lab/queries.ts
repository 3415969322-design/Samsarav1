import { normalizePythonProgress } from "@/features/python-lab/progress";
import { prisma } from "@/lib/db/prisma";

export async function getPythonLabProgress(userId: string) {
  const progress = await prisma.pythonLabProgress.findUnique({
    select: {
      codeByMission: true,
      completedMissionIds: true,
      currentMissionId: true,
      unlockedCapabilities: true,
    },
    where: { userId },
  });

  return normalizePythonProgress(progress);
}
