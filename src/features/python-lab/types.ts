import type { Language } from "@/lib/i18n/dictionary";

export const pythonMissionIds = [
  "identity",
  "threshold",
  "signal",
  "memory",
  "tool",
] as const;

export type PythonMissionId = (typeof pythonMissionIds)[number];
export type PythonCapability =
  | "Variables"
  | "Conditional Logic"
  | "Iteration"
  | "Structured Data"
  | "Functions";

export type LocalizedText = Record<Language, string>;
export type RuntimeValue =
  | boolean
  | number
  | string
  | null
  | RuntimeValue[]
  | { [key: string]: RuntimeValue };

export type RuntimeProbe = {
  error?: string;
  ok: boolean;
  value?: RuntimeValue;
};

export type RuntimeCaseConfig = {
  id: string;
  inputs: Record<string, RuntimeValue>;
  probes: Record<string, string>;
};

export type RuntimeCaseResult = {
  error?: string;
  globals: Record<string, RuntimeValue>;
  id: string;
  probes: Record<string, RuntimeProbe>;
  stderr: string;
  stdout: string;
};

export type PythonRunResult = {
  cases: RuntimeCaseResult[];
  durationMs: number;
};

export type SystemField = {
  label: LocalizedText;
  tone?: "default" | "danger" | "success" | "warning";
  value: string;
};

export type MissionValidationResult = {
  message: LocalizedText;
  status: "complete" | "incorrect";
  systemFields: SystemField[];
};

export type PythonMission = {
  capability: PythonCapability;
  completionMessage: LocalizedText;
  description: LocalizedText;
  hints: LocalizedText[];
  id: PythonMissionId;
  initialCode: string;
  initialSystemFields: SystemField[];
  insight: LocalizedText;
  number: string;
  objectives: LocalizedText[];
  runtimeCases: RuntimeCaseConfig[];
  title: LocalizedText;
  validate: (result: PythonRunResult) => MissionValidationResult;
};

export type PythonLabProgressState = {
  codeByMission: Partial<Record<PythonMissionId, string>>;
  completedMissionIds: PythonMissionId[];
  currentMissionId: PythonMissionId;
  unlockedCapabilities: PythonCapability[];
};

export function localize(text: LocalizedText, language: Language) {
  return text[language];
}
