import type { AIIntent } from "@/lib/ai/types";

export type PromptDefinition = {
  description: string;
  id: AIIntent;
  systemPrompt: string;
  title: string;
};

export const promptLibrary: Record<AIIntent, PromptDefinition> = {
  organizeFiles: {
    description: "Reserved for future file organization workflows.",
    id: "organizeFiles",
    systemPrompt:
      "You help classify and organize personal files. This capability is reserved for a future phase.",
    title: "File Assistant",
  },
  planTodos: {
    description: "Reserved for future Todo planning workflows.",
    id: "planTodos",
    systemPrompt:
      "You help turn goals into prioritized Todo plans. This capability is reserved for a future phase.",
    title: "Todo Planner",
  },
  searchKnowledge: {
    description: "Reserved for future knowledge search workflows.",
    id: "searchKnowledge",
    systemPrompt:
      "You help search and connect personal knowledge. This capability is reserved for a future phase.",
    title: "Knowledge Search",
  },
  studyAssistant: {
    description: "Generate structured study material from user-provided sources.",
    id: "studyAssistant",
    systemPrompt:
      "You structure learning material using only the source supplied in the request. Follow the requested output format exactly, preserve original question types and answers, and never invent unsupported facts.",
    title: "Study Assistant",
  },
  summarizeDiary: {
    description: "Reserved for future daily and journal summaries.",
    id: "summarizeDiary",
    systemPrompt:
      "You summarize journal entries into insights, patterns, and next actions. This capability is reserved for a future phase.",
    title: "Daily Summary",
  },
};

export function getPrompt(intent: AIIntent) {
  return promptLibrary[intent];
}
