import assert from "node:assert/strict";
import test from "node:test";
import { pythonMissions } from "../src/features/python-lab/missions";
import { isMissionUnlocked, normalizePythonProgress } from "../src/features/python-lab/progress";
import type { PythonRunResult, RuntimeValue } from "../src/features/python-lab/types";

function runResult(
  cases: Array<{
    id: string;
    probes: Record<string, RuntimeValue>;
    stdout?: string;
  }>,
): PythonRunResult {
  return {
    cases: cases.map((entry) => ({
      globals: {},
      id: entry.id,
      probes: Object.fromEntries(
        Object.entries(entry.probes).map(([key, value]) => [key, { ok: true, value }]),
      ),
      stderr: "",
      stdout: entry.stdout ?? "",
    })),
    durationMs: 12,
  };
}

test("Python Lab mission validators accept behavioral equivalents", () => {
  const [identity, threshold, signal, memory, tool] = pythonMissions;

  assert.equal(identity.validate(runResult([{
    id: "primary",
    probes: { age: 20, field: "Design", name: "Mira" },
    stdout: "Mira\n20\nDesign",
  }])).status, "complete");

  assert.equal(threshold.validate(runResult([
    { id: "low", probes: { energy: 19, status: "LOW" } },
    { id: "stable", probes: { status: "STABLE" } },
    { id: "boundary", probes: { status: "STABLE" } },
  ])).status, "complete");

  assert.equal(signal.validate(runResult([
    { id: "primary", probes: { active: [31, 44], signals: [12, 31, 7, 44, 18] } },
    { id: "alternate", probes: { active: [30, 81, 55] } },
  ])).status, "complete");

  assert.equal(memory.validate(runResult([
    { id: "primary", probes: { profile: { iterations: 12, name: "Mira", status: "restored" }, summary: "Mira / 12" } },
    { id: "alternate", probes: { profile: { iterations: 27, name: "Ivo", status: "restored" }, summary: "Ivo / 27" } },
  ])).status, "complete");

  assert.equal(tool.validate(runResult([{
    id: "primary",
    probes: { atBoundary: "STABLE", high: "STABLE", low: "LOW" },
  }])).status, "complete");
});

test("Python Lab validation checks hidden cases, not source text", () => {
  const threshold = pythonMissions[1];
  const result = threshold.validate(runResult([
    { id: "low", probes: { energy: 19, status: "LOW" } },
    { id: "stable", probes: { status: "LOW" } },
    { id: "boundary", probes: { status: "LOW" } },
  ]));

  assert.equal(result.status, "incorrect");
});

test("Python Lab progress normalization isolates valid mission data", () => {
  const progress = normalizePythonProgress({
    codeByMission: { identity: "print('ok')", invalid: "discard" },
    completedMissionIds: ["identity", "identity", "invalid"],
    currentMissionId: "threshold",
    unlockedCapabilities: ["Variables", "Not a capability"],
  });

  assert.deepEqual(progress.completedMissionIds, ["identity"]);
  assert.deepEqual(progress.unlockedCapabilities, ["Variables"]);
  assert.deepEqual(progress.codeByMission, { identity: "print('ok')" });
  assert.equal(progress.currentMissionId, "threshold");
  assert.equal(isMissionUnlocked("threshold", progress.completedMissionIds), true);
  assert.equal(isMissionUnlocked("signal", progress.completedMissionIds), false);
});
