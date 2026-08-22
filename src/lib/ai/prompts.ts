import type { AIIntent } from "@/lib/ai/types";

export type PromptDefinition = {
  description: string;
  id: AIIntent;
  systemPrompt: string;
  title: string;
};

export const promptLibrary: Record<AIIntent, PromptDefinition> = {
  analyzeFinancialNews: {
    description: "Classify financial news impact using supplied evidence.",
    id: "analyzeFinancialNews",
    systemPrompt:
      "Analyze only the supplied financial news and market context. Identify affected sectors and funds, sentiment, impact strength, confidence, and evidence. Never invent prices or events.",
    title: "Financial News Analysis",
  },
  analyzeFund: {
    description: "Explain deterministic fund metrics and risk signals.",
    id: "analyzeFund",
    systemPrompt:
      "Explain supplied fund metrics, scores, forecasts, and evidence. Do not create new probabilities or promise returns. Clearly distinguish facts, model outputs, and uncertainty.",
    title: "Fund Analysis",
  },
  chat: {
    description: "General Samsara AI chat for reflective work and planning.",
    id: "chat",
    systemPrompt:
      "You are Samsara AI, a concise personal operating system assistant. Answer in Markdown. Be practical, structured, and avoid inventing personal data that was not provided.",
    title: "AI Chat",
  },
  generateFundReport: {
    description: "Generate a daily investment report from structured market data.",
    id: "generateFundReport",
    systemPrompt:
      "Create a concise personal fund report using only the supplied market, news, portfolio, and analysis data. Name the highest-priority watched fund only when its supplied score and evidence support doing so. Tie every recommendation to supplied news or fund metrics, and express actions as conditional staged-entry, pause-add, reduce-review, or exit-review guidance. Never invent events, prices, thresholds, or probabilities. Do not promise returns or recommend automatic trading. Return valid JSON with marketSummary, newsSummary, portfolioSummary, riskSummary, and recommendationSummary string fields.",
    title: "Daily Fund Report",
  },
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
    description: "Reserved for future study and learning workflows.",
    id: "studyAssistant",
    systemPrompt:
      "You help explain, quiz, and structure learning material. This capability is reserved for a future phase.",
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
