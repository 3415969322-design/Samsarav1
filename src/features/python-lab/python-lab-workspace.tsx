"use client";

import CodeMirror from "@uiw/react-codemirror";
import { python } from "@codemirror/lang-python";
import {
  Activity,
  AlertTriangle,
  Check,
  ChevronRight,
  Circle,
  Code2,
  Lightbulb,
  LoaderCircle,
  LockKeyhole,
  Play,
  RotateCcw,
  ServerCog,
  Terminal,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLanguage } from "@/components/i18n/language-provider";
import { useTheme } from "@/components/theme/theme-provider";
import { Badge } from "@/components/ui/badge";
import { savePythonLabProgressAction } from "@/features/python-lab/actions";
import {
  getNextPythonMission,
  getPythonMission,
  pythonMissions,
} from "@/features/python-lab/missions";
import { isMissionUnlocked } from "@/features/python-lab/progress";
import {
  localize,
  type MissionValidationResult,
  type PythonLabProgressState,
  type PythonMissionId,
  type SystemField,
} from "@/features/python-lab/types";
import {
  PythonRuntimeClient,
  type PythonRuntimeStatus,
} from "@/features/python-lab/runtime-client";
import { cn } from "@/lib/utils";

type ErrorFeedback = {
  detail: string;
  kind: "runtime" | "syntax" | "timeout";
  title: string;
};

function explainError(message: string, language: "en" | "zh"): ErrorFeedback {
  const finalLine = message.split("\n").filter(Boolean).at(-1) ?? message;
  if (/SyntaxError|IndentationError|TabError/.test(message)) {
    return {
      detail: language === "zh"
        ? `Python 无法理解当前程序。检查错误位置附近的冒号、括号和缩进。${finalLine}`
        : `Python could not parse the program. Check colons, brackets, and indentation near the reported line. ${finalLine}`,
      kind: "syntax",
      title: language === "zh" ? "语法错误" : "Syntax error",
    };
  }
  if (/5 seconds|infinite loop/i.test(message)) {
    return {
      detail: language === "zh"
        ? "程序运行超过 5 秒，系统已停止并重启 Python 运行时。检查循环是否永远无法结束。"
        : "The program exceeded 5 seconds, so Samsara stopped it and restarted Python. Check whether a loop can finish.",
      kind: "timeout",
      title: language === "zh" ? "执行已中断" : "Execution interrupted",
    };
  }
  return {
    detail: language === "zh"
      ? `程序已开始执行，但运行过程中遇到问题：${finalLine}`
      : `The program started, but failed while running: ${finalLine}`,
    kind: "runtime",
    title: language === "zh" ? "运行时错误" : "Runtime error",
  };
}

function toneClass(tone: SystemField["tone"]) {
  if (tone === "success") return "text-accent";
  if (tone === "danger") return "text-danger";
  if (tone === "warning") return "python-warning-text";
  return "text-foreground";
}

export function PythonLabWorkspace({
  initialProgress,
}: {
  initialProgress: PythonLabProgressState;
}) {
  const { language } = useLanguage();
  const { theme } = useTheme();
  const [activeMissionId, setActiveMissionId] = useState(initialProgress.currentMissionId);
  const [codeByMission, setCodeByMission] = useState(initialProgress.codeByMission);
  const [completedMissionIds, setCompletedMissionIds] = useState(initialProgress.completedMissionIds);
  const [unlockedCapabilities, setUnlockedCapabilities] = useState(initialProgress.unlockedCapabilities);
  const [runtimeStatus, setRuntimeStatus] = useState<PythonRuntimeStatus>("loading");
  const [runtimeMessage, setRuntimeMessage] = useState("Loading Python runtime...");
  const [runtimeGeneration, setRuntimeGeneration] = useState(0);
  const [validation, setValidation] = useState<MissionValidationResult | null>(null);
  const [errorFeedback, setErrorFeedback] = useState<ErrorFeedback | null>(null);
  const [consoleOutput, setConsoleOutput] = useState("");
  const [revealedHints, setRevealedHints] = useState(0);
  const [saveState, setSaveState] = useState<"error" | "idle" | "saving" | "saved">("idle");
  const runtimeRef = useRef<PythonRuntimeClient | null>(null);
  const saveQueueRef = useRef<Promise<void>>(Promise.resolve());
  const mission = getPythonMission(activeMissionId);
  const code = codeByMission[activeMissionId] ?? mission.initialCode;
  const nextMission = getNextPythonMission(activeMissionId);
  const systemFields = validation?.systemFields ?? mission.initialSystemFields;
  const completed = completedMissionIds.includes(activeMissionId);

  const progressState = useMemo<PythonLabProgressState>(() => ({
    codeByMission,
    completedMissionIds,
    currentMissionId: activeMissionId,
    unlockedCapabilities,
  }), [activeMissionId, codeByMission, completedMissionIds, unlockedCapabilities]);

  useEffect(() => {
    const runtime = new PythonRuntimeClient((status, message) => {
      setRuntimeStatus(status);
      setRuntimeMessage(message);
    });
    runtimeRef.current = runtime;
    return () => {
      runtime.dispose();
      if (runtimeRef.current === runtime) runtimeRef.current = null;
    };
  }, [runtimeGeneration]);

  const persist = useCallback((state: PythonLabProgressState) => {
    setSaveState("saving");
    const request = saveQueueRef.current.then(async () => {
      try {
        const result = await savePythonLabProgressAction(state);
        setSaveState(result.ok ? "saved" : "error");
      } catch {
        setSaveState("error");
      }
    });
    saveQueueRef.current = request;
    return request;
  }, []);

  const updateCode = (nextCode: string) => {
    setCodeByMission((current) => ({ ...current, [activeMissionId]: nextCode }));
    setValidation(null);
    setErrorFeedback(null);
    setSaveState("idle");
  };

  const selectMission = (id: PythonMissionId) => {
    if (!isMissionUnlocked(id, completedMissionIds)) return;
    const nextState = { ...progressState, currentMissionId: id };
    setActiveMissionId(id);
    setValidation(null);
    setErrorFeedback(null);
    setConsoleOutput("");
    setRevealedHints(0);
    void persist(nextState);
  };

  const resetMission = () => {
    const nextCodeByMission = { ...codeByMission, [activeMissionId]: mission.initialCode };
    const nextState = { ...progressState, codeByMission: nextCodeByMission };
    setCodeByMission(nextCodeByMission);
    setValidation(null);
    setErrorFeedback(null);
    setConsoleOutput("");
    setRevealedHints(0);
    void persist(nextState);
  };

  const runCode = useCallback(async () => {
    const runtime = runtimeRef.current;
    if (!runtime || runtimeStatus !== "ready") return;

    const nextCodeByMission = { ...codeByMission, [activeMissionId]: code };
    setCodeByMission(nextCodeByMission);
    setValidation(null);
    setErrorFeedback(null);
    setConsoleOutput("");

    try {
      const result = await runtime.run(code, mission.runtimeCases);
      const primary = result.cases[0];
      const output = [primary?.stdout, primary?.stderr].filter(Boolean).join("\n");
      setConsoleOutput(output || (language === "zh" ? "（没有输出）" : "(no output)"));

      if (primary?.error) {
        setErrorFeedback(explainError(primary.error, language));
        await persist({ ...progressState, codeByMission: nextCodeByMission });
        return;
      }

      const nextValidation = mission.validate(result);
      setValidation(nextValidation);
      if (nextValidation.status !== "complete") {
        await persist({ ...progressState, codeByMission: nextCodeByMission });
        return;
      }

      const nextCompleted = completedMissionIds.includes(activeMissionId)
        ? completedMissionIds
        : [...completedMissionIds, activeMissionId];
      const nextCapabilities = unlockedCapabilities.includes(mission.capability)
        ? unlockedCapabilities
        : [...unlockedCapabilities, mission.capability];
      setCompletedMissionIds(nextCompleted);
      setUnlockedCapabilities(nextCapabilities);
      await persist({
        codeByMission: nextCodeByMission,
        completedMissionIds: nextCompleted,
        currentMissionId: activeMissionId,
        unlockedCapabilities: nextCapabilities,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setErrorFeedback(explainError(message, language));
      setConsoleOutput(message);
    }
  }, [
    activeMissionId,
    code,
    codeByMission,
    completedMissionIds,
    language,
    mission,
    persist,
    progressState,
    runtimeStatus,
    unlockedCapabilities,
  ]);

  return (
    <div
      className="space-y-4 sm:space-y-6"
      onKeyDown={(event) => {
        if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
          event.preventDefault();
          void runCode();
        }
      }}
    >
      <header className="python-lab-header overflow-hidden rounded-xl border border-line bg-panel/95 p-4 shadow-sm sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge>Python Lab</Badge>
              <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
                {language === "zh" ? "实验环境 / MVP" : "Experimental environment / MVP"}
              </span>
            </div>
            <h1 className="mt-3 text-2xl font-semibold sm:text-3xl">
              {language === "zh" ? "通过控制系统学习 Python" : "Learn Python by operating the system"}
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
              {language === "zh"
                ? "观察问题，修改代码，运行并理解系统反馈。没有积分，也没有死记硬背。"
                : "Observe the problem, change the code, run it, and understand the system response. No points. No memorization theater."}
            </p>
          </div>
          <div className="grid grid-cols-5 gap-1.5 sm:gap-2" aria-label={language === "zh" ? "能力图谱" : "Capability graph"}>
            {pythonMissions.map((entry) => {
              const unlocked = unlockedCapabilities.includes(entry.capability);
              return (
                <div
                  className={cn(
                    "flex min-h-14 min-w-0 flex-col items-center justify-center rounded-lg border px-1.5 text-center",
                    unlocked ? "border-accent/30 bg-accent/10 text-accent" : "border-line bg-background/55 text-muted",
                  )}
                  key={entry.id}
                  title={entry.capability}
                >
                  {unlocked ? <Check className="h-4 w-4" /> : <Circle className="h-3.5 w-3.5" />}
                  <span className="mt-1 hidden max-w-24 truncate text-[10px] sm:block">{entry.capability}</span>
                </div>
              );
            })}
          </div>
        </div>
      </header>

      <nav className="flex gap-2 overflow-x-auto pb-1" aria-label={language === "zh" ? "任务列表" : "Mission list"}>
        {pythonMissions.map((entry) => {
          const unlocked = isMissionUnlocked(entry.id, completedMissionIds);
          const active = entry.id === activeMissionId;
          const isComplete = completedMissionIds.includes(entry.id);
          return (
            <button
              aria-current={active ? "step" : undefined}
              className={cn(
                "flex min-h-11 shrink-0 items-center gap-2 rounded-lg border px-3 text-left text-sm transition-colors",
                active && "border-accent/40 bg-accent/10 text-foreground",
                !active && unlocked && "border-line bg-panel text-muted hover:text-foreground",
                !unlocked && "cursor-not-allowed border-line/60 bg-background/50 text-muted/60",
              )}
              disabled={!unlocked}
              key={entry.id}
              onClick={() => selectMission(entry.id)}
              type="button"
            >
              {isComplete ? <Check className="h-4 w-4 text-accent" /> : unlocked ? <Circle className="h-3.5 w-3.5" /> : <LockKeyhole className="h-4 w-4" />}
              <span className="font-mono text-[11px]">{entry.number}</span>
              <span>{localize(entry.title, language)}</span>
            </button>
          );
        })}
      </nav>

      <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(19rem,0.78fr)_minmax(0,1.45fr)]">
        <aside className="order-2 min-w-0 space-y-4 xl:order-1">
          <section className="rounded-xl border border-line bg-panel/95 p-4 shadow-sm sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
                  Mission {mission.number} / System
                </p>
                <h2 className="mt-2 text-xl font-semibold">{localize(mission.title, language)}</h2>
              </div>
              {completed ? <Badge>{language === "zh" ? "已完成" : "Complete"}</Badge> : null}
            </div>
            <p className="mt-3 text-sm leading-6 text-muted">{localize(mission.description, language)}</p>

            <div className="python-system-grid mt-5 rounded-lg border border-line bg-background/75 p-3">
              <div className="mb-3 flex items-center justify-between border-b border-line pb-2">
                <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted">
                  <Activity className="h-4 w-4" /> {language === "zh" ? "实时状态" : "Live state"}
                </span>
                <span className={cn("h-2 w-2 rounded-full", validation?.status === "complete" ? "bg-accent" : errorFeedback ? "bg-danger" : "bg-amber-500")} />
              </div>
              <dl className="space-y-2.5">
                {systemFields.map((field) => (
                  <div className="grid grid-cols-[minmax(5rem,0.65fr)_minmax(0,1fr)] gap-3" key={field.label.en}>
                    <dt className="text-xs text-muted">{localize(field.label, language)}</dt>
                    <dd className={cn("min-w-0 break-words text-right font-mono text-xs", toneClass(field.tone))}>{field.value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="mt-5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">{language === "zh" ? "目标" : "Objectives"}</p>
              <ul className="mt-3 space-y-2.5">
                {mission.objectives.map((objective, index) => (
                  <li className="flex gap-2.5 text-sm leading-5" key={objective.en}>
                    <span className="mt-0.5 font-mono text-xs text-muted">0{index + 1}</span>
                    <span>{localize(objective, language)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section className="rounded-xl border border-line bg-panel/95 p-4 shadow-sm sm:p-5">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Lightbulb className="h-4 w-4 text-accent" />
              {language === "zh" ? "分层提示" : "Progressive hints"}
            </div>
            <div className="mt-3 space-y-2">
              {mission.hints.slice(0, revealedHints).map((hint, index) => (
                <div className="rounded-lg border border-line bg-background/65 p-3 text-sm leading-5" key={hint.en}>
                  <span className="mr-2 font-mono text-xs text-muted">H{index + 1}</span>
                  {localize(hint, language)}
                </div>
              ))}
              {revealedHints < mission.hints.length ? (
                <button
                  className="flex min-h-11 w-full items-center justify-between rounded-lg border border-dashed border-line px-3 text-sm text-muted transition-colors hover:border-accent/40 hover:text-foreground"
                  onClick={() => setRevealedHints((count) => count + 1)}
                  type="button"
                >
                  {language === "zh" ? `显示提示 ${revealedHints + 1}` : `Reveal hint ${revealedHints + 1}`}
                  <ChevronRight className="h-4 w-4" />
                </button>
              ) : null}
            </div>
          </section>
        </aside>

        <section className="order-1 min-w-0 overflow-hidden rounded-xl border border-line bg-panel/95 shadow-sm xl:order-2">
          <div className="flex flex-col gap-3 border-b border-line p-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
            <div className="flex min-w-0 items-center gap-2">
              <Code2 className="h-4 w-4 text-accent" />
              <span className="text-sm font-semibold">mission_{mission.number}.py</span>
              <span className="hidden text-xs text-muted sm:inline">
                {saveState === "saving"
                  ? (language === "zh" ? "保存中…" : "Saving...")
                  : saveState === "saved"
                    ? (language === "zh" ? "已同步" : "Synced")
                    : saveState === "error"
                      ? (language === "zh" ? "同步失败，运行后将重试" : "Sync failed; Run will retry")
                      : ""}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-line px-3 text-sm font-medium text-muted transition-colors hover:bg-background hover:text-foreground active:scale-95"
                onClick={resetMission}
                type="button"
              >
                <RotateCcw className="h-4 w-4" /> {language === "zh" ? "重置" : "Reset"}
              </button>
              <button
                className="inline-flex min-h-11 min-w-28 items-center justify-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-accent-foreground transition-opacity active:scale-95 disabled:cursor-wait disabled:opacity-55"
                disabled={runtimeStatus !== "ready"}
                onClick={() => void runCode()}
                type="button"
              >
                {runtimeStatus === "running" ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                {runtimeStatus === "running" ? (language === "zh" ? "运行中" : "Running") : (language === "zh" ? "运行" : "Run")}
              </button>
            </div>
          </div>

          <div className="python-editor-surface relative min-w-0">
            <CodeMirror
              basicSetup={{
                autocompletion: false,
                bracketMatching: true,
                closeBrackets: true,
                foldGutter: false,
                highlightActiveLine: true,
                highlightActiveLineGutter: false,
                lineNumbers: true,
              }}
              className="python-code-editor min-w-0 text-[14px]"
              extensions={[python()]}
              height="clamp(19rem, 46vh, 31rem)"
              onBlur={() => void persist(progressState)}
              onChange={updateCode}
              theme={theme}
              value={code}
            />
            {runtimeStatus === "loading" ? (
              <div className="absolute inset-0 flex items-center justify-center bg-panel/88 p-6 text-center backdrop-blur-sm">
                <div>
                  <LoaderCircle className="mx-auto h-6 w-6 animate-spin text-accent" />
                  <p className="mt-3 text-sm font-medium">{language === "zh" ? "正在加载本地 Python 运行时" : "Loading local Python runtime"}</p>
                  <p className="mt-1 max-w-sm text-xs leading-5 text-muted">{language === "zh" ? "首次进入需要下载运行环境；它不会影响 Samsara 的其他页面。" : "The first visit downloads the runtime. Other Samsara pages remain unaffected."}</p>
                </div>
              </div>
            ) : null}
          </div>

          <div className="border-t border-line bg-[#161815] text-[#e8e5db]">
            <div className="flex min-h-10 items-center justify-between border-b border-white/10 px-4">
              <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#aaa99f]">
                <Terminal className="h-4 w-4" /> Console
              </span>
              <span className="font-mono text-[10px] text-[#8c9189]">⌘/Ctrl + Enter</span>
            </div>
            <pre aria-live="polite" className="min-h-28 max-h-48 overflow-auto whitespace-pre-wrap break-words p-4 font-mono text-xs leading-5">
              {consoleOutput || <span className="text-[#777c74]">{language === "zh" ? "等待运行…" : "Awaiting execution..."}</span>}
            </pre>
          </div>

          <div aria-live="polite" className="border-t border-line p-4">
            {runtimeStatus === "error" && !errorFeedback ? (
              <div className="flex flex-col gap-3 rounded-lg border border-danger/30 bg-danger/5 p-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-semibold text-danger">{language === "zh" ? "Python 运行时加载失败" : "Python runtime failed to load"}</p>
                  <p className="mt-1 text-xs leading-5 text-muted">{runtimeMessage}</p>
                </div>
                <button className="min-h-11 rounded-lg border border-line px-3 text-sm" onClick={() => setRuntimeGeneration((value) => value + 1)} type="button">
                  {language === "zh" ? "重试" : "Retry"}
                </button>
              </div>
            ) : errorFeedback ? (
              <div className="rounded-lg border border-danger/30 bg-danger/5 p-3">
                <p className="flex items-center gap-2 text-sm font-semibold text-danger"><AlertTriangle className="h-4 w-4" /> {errorFeedback.title}</p>
                <p className="mt-2 text-sm leading-6 text-muted">{errorFeedback.detail}</p>
              </div>
            ) : validation ? (
              <div className={cn("rounded-lg border p-3", validation.status === "complete" ? "border-accent/30 bg-accent/8" : "border-amber-500/30 bg-amber-500/5")}>
                <p className="flex items-center gap-2 text-sm font-semibold">
                  {validation.status === "complete" ? <Check className="h-4 w-4 text-accent" /> : <ServerCog className="h-4 w-4 text-amber-600" />}
                  {validation.status === "complete" ? (language === "zh" ? "能力已获得" : "Capability acquired") : (language === "zh" ? "结果尚未满足目标" : "Result does not satisfy the mission yet")}
                </p>
                <p className="mt-2 text-sm leading-6">{localize(validation.message, language)}</p>
                {validation.status === "complete" ? (
                  <div className="mt-3 flex flex-col gap-3 border-t border-accent/20 pt-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-mono text-xs font-semibold text-accent">{mission.capability}</p>
                      <p className="mt-1 text-xs leading-5 text-muted">{localize(mission.completionMessage, language)}</p>
                    </div>
                    {nextMission ? (
                      <button className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-accent-foreground active:scale-95" onClick={() => selectMission(nextMission.id)} type="button">
                        {language === "zh" ? "进入下一任务" : "Next mission"} <ChevronRight className="h-4 w-4" />
                      </button>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="flex items-start gap-3 text-sm text-muted">
                <ServerCog className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                <p className="leading-6">{localize(mission.insight, language)}</p>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
