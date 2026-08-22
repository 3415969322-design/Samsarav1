import { pythonMissions, isPythonMissionId } from "@/features/python-lab/missions";
import {
  type PythonCapability,
  type PythonLabProgressState,
  type PythonMissionId,
  pythonMissionIds,
} from "@/features/python-lab/types";

const capabilities = new Set<PythonCapability>(
  pythonMissions.map((mission) => mission.capability),
);

function stringArray(value: unknown) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

export function normalizePythonProgress(value?: {
  codeByMission: unknown;
  completedMissionIds: unknown;
  currentMissionId: string;
  unlockedCapabilities: unknown;
} | null): PythonLabProgressState {
  const completedMissionIds = stringArray(value?.completedMissionIds)
    .filter(isPythonMissionId)
    .filter((id, index, items) => items.indexOf(id) === index)
    .sort((a, b) => pythonMissionIds.indexOf(a) - pythonMissionIds.indexOf(b));
  const unlockedCapabilities = stringArray(value?.unlockedCapabilities)
    .filter((item): item is PythonCapability => capabilities.has(item as PythonCapability))
    .filter((item, index, items) => items.indexOf(item) === index);
  const rawCode = value?.codeByMission;
  const codeByMission: Partial<Record<PythonMissionId, string>> = {};

  if (rawCode && typeof rawCode === "object" && !Array.isArray(rawCode)) {
    for (const [id, code] of Object.entries(rawCode)) {
      if (isPythonMissionId(id) && typeof code === "string") codeByMission[id] = code;
    }
  }

  return {
    codeByMission,
    completedMissionIds,
    currentMissionId: value?.currentMissionId && isPythonMissionId(value.currentMissionId)
      ? value.currentMissionId
      : "identity",
    unlockedCapabilities,
  };
}

export function isMissionUnlocked(
  id: PythonMissionId,
  completedMissionIds: readonly PythonMissionId[],
) {
  const index = pythonMissionIds.indexOf(id);
  if (index === 0) return true;
  return completedMissionIds.includes(id) || completedMissionIds.includes(pythonMissionIds[index - 1]);
}
