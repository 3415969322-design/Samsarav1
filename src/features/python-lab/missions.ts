import {
  type LocalizedText,
  type MissionValidationResult,
  type PythonMission,
  type PythonMissionId,
  type PythonRunResult,
  type RuntimeCaseResult,
  type RuntimeValue,
  pythonMissionIds,
} from "@/features/python-lab/types";

const text = (en: string, zh: string): LocalizedText => ({ en, zh });

function findCase(result: PythonRunResult, id: string) {
  return result.cases.find((entry) => entry.id === id);
}

function probeValue(entry: RuntimeCaseResult | undefined, key: string) {
  const probe = entry?.probes[key];
  return probe?.ok ? probe.value : undefined;
}

function valueLabel(value: RuntimeValue | undefined) {
  if (value === undefined) return "—";
  if (typeof value === "string") return value;
  return JSON.stringify(value);
}

const success = (
  message: LocalizedText,
  systemFields: MissionValidationResult["systemFields"],
): MissionValidationResult => ({ message, status: "complete", systemFields });

const incorrect = (
  message: LocalizedText,
  systemFields: MissionValidationResult["systemFields"],
): MissionValidationResult => ({ message, status: "incorrect", systemFields });

export const pythonMissions: readonly PythonMission[] = [
  {
    capability: "Variables",
    completionMessage: text(
      "You can now store and modify system information.",
      "你现在可以存储并修改系统信息。",
    ),
    description: text(
      "The Identity Node has lost its profile. Replace the damaged values, then print all three fields.",
      "身份节点的档案已经损坏。替换三个异常值，然后将三个字段全部输出。",
    ),
    hints: [
      text("Start by replacing the text inside quotation marks.", "先替换引号中的文字。"),
      text("A text value uses quotes. An integer such as age does not.", "文本需要引号，年龄这样的整数不需要引号。"),
      text('Keep the three print(...) calls so the node can read your values.', "保留三个 print(...) 调用，让节点能够读取你的值。"),
    ],
    id: "identity",
    initialCode: `# Restore the identity node.
name = "Unknown"
age = 0
field = "Unknown"

print(name)
print(age)
print(field)`,
    initialSystemFields: [
      { label: text("Name", "姓名"), value: "Unknown" },
      { label: text("Age", "年龄"), value: "0" },
      { label: text("Field", "领域"), value: "Unknown" },
    ],
    insight: text(
      "The values you changed are variables: named references to information the program can use later.",
      "你刚才修改的是变量：程序可以在后续步骤中继续使用的、有名字的信息。",
    ),
    number: "001",
    objectives: [
      text("Give the node a non-empty name.", "给节点设置一个非空姓名。"),
      text("Set age to a positive integer.", "将年龄设为正整数。"),
      text("Replace the unknown field and print all values.", "替换未知领域并输出所有值。"),
    ],
    runtimeCases: [{ id: "primary", inputs: {}, probes: { age: "age", field: "field", name: "name" } }],
    title: text("Identity", "身份"),
    validate(result) {
      const entry = findCase(result, "primary");
      const name = probeValue(entry, "name");
      const age = probeValue(entry, "age");
      const field = probeValue(entry, "field");
      const fields = [
        { label: text("Name", "姓名"), value: valueLabel(name) },
        { label: text("Age", "年龄"), value: valueLabel(age) },
        { label: text("Field", "领域"), value: valueLabel(field) },
      ];
      const lines = entry?.stdout.split("\n").map((line) => line.trim()).filter(Boolean) ?? [];
      const valid =
        typeof name === "string" && name.trim() !== "" && name.toLowerCase() !== "unknown" &&
        typeof age === "number" && Number.isInteger(age) && age > 0 &&
        typeof field === "string" && field.trim() !== "" && field.toLowerCase() !== "unknown" &&
        lines.includes(name) && lines.includes(String(age)) && lines.includes(field);

      return valid
        ? success(text("Identity record restored.", "身份档案已恢复。"), fields)
        : incorrect(text("The program ran, but the profile is still incomplete or not fully printed.", "程序已经运行，但档案仍不完整，或没有完整输出。"), fields);
    },
  },
  {
    capability: "Conditional Logic",
    completionMessage: text(
      "You can now make a system choose between outcomes.",
      "你现在可以让系统根据条件选择不同结果。",
    ),
    description: text(
      "Classify the energy node. Below 30 is LOW; 30 or above is STABLE.",
      "判断能量节点状态：低于 30 为 LOW，达到或超过 30 为 STABLE。",
    ),
    hints: [
      text("Ask a yes-or-no question about energy.", "先对 energy 提出一个结果只有真或假的问题。"),
      text("Use if for the LOW branch and else for the STABLE branch.", "使用 if 处理 LOW 分支，使用 else 处理 STABLE 分支。"),
      text('Set status = "LOW" in one branch and status = "STABLE" in the other.', '在两个分支中分别设置 status = "LOW" 和 status = "STABLE"。'),
    ],
    id: "threshold",
    initialCode: `energy = __samsara_energy__
status = "UNKNOWN"

# Decide whether the node is LOW or STABLE.

print(status)`,
    initialSystemFields: [
      { label: text("Energy", "能量"), value: "19" },
      { label: text("Node state", "节点状态"), tone: "warning", value: "UNKNOWN" },
    ],
    insight: text(
      "A conditional lets the same program respond differently when the system state changes.",
      "条件逻辑让同一个程序能够根据系统状态变化做出不同响应。",
    ),
    number: "002",
    objectives: [
      text("Produce LOW when energy is below 30.", "energy 低于 30 时得到 LOW。"),
      text("Produce STABLE when energy is 30 or higher.", "energy 达到或超过 30 时得到 STABLE。"),
    ],
    runtimeCases: [
      { id: "low", inputs: { __samsara_energy__: 19 }, probes: { energy: "energy", status: "status" } },
      { id: "stable", inputs: { __samsara_energy__: 47 }, probes: { status: "status" } },
      { id: "boundary", inputs: { __samsara_energy__: 30 }, probes: { status: "status" } },
    ],
    title: text("Threshold", "阈值"),
    validate(result) {
      const low = findCase(result, "low");
      const lowStatus = probeValue(low, "status");
      const stableStatus = probeValue(findCase(result, "stable"), "status");
      const boundaryStatus = probeValue(findCase(result, "boundary"), "status");
      const fields = [
        { label: text("Energy", "能量"), value: valueLabel(probeValue(low, "energy")) },
        { label: text("Current state", "当前状态"), tone: lowStatus === "LOW" ? "warning" as const : "danger" as const, value: valueLabel(lowStatus) },
        { label: text("Hidden checks", "隐藏检查"), value: `${stableStatus ?? "—"} / ${boundaryStatus ?? "—"}` },
      ];
      return lowStatus === "LOW" && stableStatus === "STABLE" && boundaryStatus === "STABLE"
        ? success(text("The node now responds correctly across the threshold.", "节点现在能够正确响应阈值两侧的状态。"), fields)
        : incorrect(text("The current case may look right, but another energy level still produces the wrong state.", "当前能量可能正确，但其他能量值仍产生了错误状态。"), fields);
    },
  },
  {
    capability: "Iteration",
    completionMessage: text(
      "You can now express repeated work once and apply it to many values.",
      "你现在可以只描述一次重复工作，并把它应用到多个值。",
    ),
    description: text(
      "Extract every signal at or above 30 into active_signals. The input changes during verification.",
      "将所有达到或超过 30 的信号放入 active_signals。验证时输入数据会发生变化。",
    ),
    hints: [
      text("Process signals one value at a time instead of naming each position.", "逐个处理 signals 中的值，不要手动指定每个位置。"),
      text("A for loop can visit every value in a list.", "for 循环可以依次访问列表中的每个值。"),
      text("Inside the loop, append values that meet the threshold.", "在循环内部，把满足阈值的值 append 到结果列表。"),
    ],
    id: "signal",
    initialCode: `signals = __samsara_signals__
active_signals = []

# Collect every signal that is 30 or higher.

print(active_signals)`,
    initialSystemFields: [
      { label: text("Incoming", "输入信号"), value: "[12, 31, 7, 44, 18]" },
      { label: text("Active", "有效信号"), value: "[]" },
    ],
    insight: text(
      "Iteration abstracts a repeated action. The logic stays the same even when the data changes.",
      "迭代把重复行为抽象出来。即使数据变化，处理逻辑仍然相同。",
    ),
    number: "003",
    objectives: [
      text("Inspect every signal.", "检查每一个信号。"),
      text("Keep only values at or above 30.", "只保留达到或超过 30 的值。"),
      text("Work for a second unseen signal list.", "对另一组未展示的信号同样有效。"),
    ],
    runtimeCases: [
      { id: "primary", inputs: { __samsara_signals__: [12, 31, 7, 44, 18] }, probes: { active: "active_signals", signals: "signals" } },
      { id: "alternate", inputs: { __samsara_signals__: [30, 2, 81, 29, 55] }, probes: { active: "active_signals" } },
    ],
    title: text("Signal", "信号"),
    validate(result) {
      const primary = findCase(result, "primary");
      const active = probeValue(primary, "active");
      const alternate = probeValue(findCase(result, "alternate"), "active");
      const valid = JSON.stringify(active) === JSON.stringify([31, 44]) && JSON.stringify(alternate) === JSON.stringify([30, 81, 55]);
      const fields = [
        { label: text("Incoming", "输入信号"), value: valueLabel(probeValue(primary, "signals")) },
        { label: text("Active", "有效信号"), tone: valid ? "success" as const : "warning" as const, value: valueLabel(active) },
        { label: text("Alternate input", "备用输入"), value: valueLabel(alternate) },
      ];
      return valid
        ? success(text("Signal extraction remains correct when the input changes.", "输入变化后，信号提取仍然正确。"), fields)
        : incorrect(text("The program ran, but active_signals does not yet contain exactly the qualifying values.", "程序已运行，但 active_signals 还没有准确包含所有符合条件的值。"), fields);
    },
  },
  {
    capability: "Structured Data",
    completionMessage: text(
      "You can now read and update structured records.",
      "你现在可以读取和更新结构化记录。",
    ),
    description: text(
      "Restore the profile status, then build a summary that contains its name and iteration count.",
      "恢复档案状态，并创建一个同时包含姓名和迭代次数的摘要。",
    ),
    hints: [
      text('Dictionary values are accessed with a key such as profile["name"].', '字典中的值可以用 profile["name"] 这样的键访问。'),
      text('Update profile["status"] to "restored".', '将 profile["status"] 更新为 "restored"。'),
      text("Use an f-string to place the name and iterations inside summary.", "使用 f-string 把姓名和迭代次数放进 summary。"),
    ],
    id: "memory",
    initialCode: `profile = __samsara_profile__

# Restore the profile and summarize its data.
profile["status"] = "unknown"
summary = ""

print(summary)`,
    initialSystemFields: [
      { label: text("Record", "档案"), value: "Mira" },
      { label: text("Status", "状态"), tone: "warning", value: "unknown" },
      { label: text("Iterations", "迭代次数"), value: "12" },
    ],
    insight: text(
      "A dictionary groups related values under meaningful keys, so data describes itself more clearly than a list of positions.",
      "字典通过有意义的键组织相关信息，比只依赖位置的列表更容易表达数据含义。",
    ),
    number: "004",
    objectives: [
      text('Set profile status to "restored".', '将 profile 状态设置为 "restored"。'),
      text("Read name and iterations through dictionary keys.", "通过字典键读取姓名和迭代次数。"),
      text("Place both values in summary.", "在 summary 中包含这两个值。"),
    ],
    runtimeCases: [
      { id: "primary", inputs: { __samsara_profile__: { iterations: 12, name: "Mira", status: "unknown" } }, probes: { profile: "profile", summary: "summary" } },
      { id: "alternate", inputs: { __samsara_profile__: { iterations: 27, name: "Ivo", status: "unknown" } }, probes: { profile: "profile", summary: "summary" } },
    ],
    title: text("Memory", "记忆"),
    validate(result) {
      const primary = findCase(result, "primary");
      const profile = probeValue(primary, "profile");
      const summary = probeValue(primary, "summary");
      const alternate = findCase(result, "alternate");
      const alternateProfile = probeValue(alternate, "profile");
      const alternateSummary = probeValue(alternate, "summary");
      const isRecord = (value: RuntimeValue | undefined): value is Record<string, RuntimeValue> => Boolean(value) && typeof value === "object" && !Array.isArray(value);
      const valid =
        isRecord(profile) && profile.status === "restored" &&
        typeof summary === "string" && summary.includes("Mira") && summary.includes("12") &&
        isRecord(alternateProfile) && alternateProfile.status === "restored" &&
        typeof alternateSummary === "string" && alternateSummary.includes("Ivo") && alternateSummary.includes("27");
      const fields = [
        { label: text("Profile", "档案"), value: valueLabel(profile) },
        { label: text("Summary", "摘要"), tone: valid ? "success" as const : "warning" as const, value: valueLabel(summary) },
      ];
      return valid
        ? success(text("The record is restored and remains adaptable to new profile data.", "档案已恢复，并且能够适应新的档案数据。"), fields)
        : incorrect(text("The profile or summary is still incomplete. Make sure you read values from the dictionary.", "档案或摘要仍不完整。请确认你是从字典中读取这些值。"), fields);
    },
  },
  {
    capability: "Functions",
    completionMessage: text(
      "You are no longer only operating the system. You can now create tools inside it.",
      "你不再只是操作系统。现在，你可以在系统内部创造工具。",
    ),
    description: text(
      "Complete classify_signal(value). It must return LOW below 30 and STABLE otherwise.",
      "完成 classify_signal(value)：低于 30 时返回 LOW，否则返回 STABLE。",
    ),
    hints: [
      text("A function keeps reusable logic under one name.", "函数把可以复用的逻辑收纳在一个名字下面。"),
      text("Use the value parameter inside an if/else decision.", "在 if/else 判断中使用参数 value。"),
      text('Use return "LOW" and return "STABLE" instead of only printing.', '使用 return "LOW" 和 return "STABLE"，不要只使用 print。'),
    ],
    id: "tool",
    initialCode: `def classify_signal(value):
    # Return "LOW" below 30, otherwise "STABLE".
    pass

print(classify_signal(19))`,
    initialSystemFields: [
      { label: text("Tool", "工具"), value: "classify_signal(value)" },
      { label: text("Test status", "测试状态"), tone: "warning", value: "NOT READY" },
    ],
    insight: text(
      "A function is a tool with a defined input and output. You can apply it repeatedly without rebuilding the logic.",
      "函数是拥有明确输入与输出的工具。你可以反复使用它，而不必重复构建逻辑。",
    ),
    number: "005",
    objectives: [
      text("Accept one value parameter.", "接收一个 value 参数。"),
      text("Return LOW or STABLE instead of printing inside the function.", "在函数内部返回 LOW 或 STABLE，而不是只输出。"),
      text("Pass several unseen test values.", "通过多个未展示的测试值。"),
    ],
    runtimeCases: [{
      id: "primary",
      inputs: {},
      probes: {
        atBoundary: "classify_signal(30)",
        high: "classify_signal(88)",
        low: "classify_signal(7)",
      },
    }],
    title: text("Tool", "工具"),
    validate(result) {
      const entry = findCase(result, "primary");
      const low = probeValue(entry, "low");
      const boundary = probeValue(entry, "atBoundary");
      const high = probeValue(entry, "high");
      const valid = low === "LOW" && boundary === "STABLE" && high === "STABLE";
      const fields = [
        { label: text("Input 7", "输入 7"), value: valueLabel(low) },
        { label: text("Input 30", "输入 30"), value: valueLabel(boundary) },
        { label: text("Input 88", "输入 88"), value: valueLabel(high) },
        { label: text("Test status", "测试状态"), tone: valid ? "success" as const : "danger" as const, value: valid ? "READY" : "INCOMPLETE" },
      ];
      return valid
        ? success(text("The classifier is now a reusable system tool.", "分类器现在已经成为可复用的系统工具。"), fields)
        : incorrect(text("The function ran, but one or more inputs returned the wrong value.", "函数已经运行，但一个或多个输入返回了错误结果。"), fields);
    },
  },
] as const;

export const pythonMissionById = new Map(pythonMissions.map((mission) => [mission.id, mission]));

export function isPythonMissionId(value: string): value is PythonMissionId {
  return pythonMissionIds.includes(value as PythonMissionId);
}

export function getPythonMission(id: PythonMissionId) {
  return pythonMissionById.get(id) ?? pythonMissions[0];
}

export function getNextPythonMission(id: PythonMissionId) {
  const index = pythonMissionIds.indexOf(id);
  return index >= 0 ? pythonMissions[index + 1] : undefined;
}
