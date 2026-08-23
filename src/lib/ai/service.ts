import { env } from "@/lib/config/env";
import { getPrompt } from "@/lib/ai/prompts";
import { LocalAIProvider } from "@/lib/ai/providers/local";
import { OpenAICompatibleProvider } from "@/lib/ai/providers/openai-compatible";
import type {
  AIChatMessage,
  AIChatResponse,
  AIContextItem,
  AIProvider,
} from "@/lib/ai/types";

function createAIProvider(): AIProvider {
  if (env.AI_PROVIDER === "openai-compatible" && env.AI_API_KEY) {
    return new OpenAICompatibleProvider({
      apiKey: env.AI_API_KEY,
      baseUrl: env.AI_BASE_URL,
      model: env.AI_MODEL,
    });
  }

  return new LocalAIProvider();
}

export class AIService {
  constructor(private readonly provider: AIProvider) {}

  get providerName() {
    return this.provider.name;
  }

  async complete({
    messages,
    systemPrompt,
    temperature = 0.2,
  }: {
    messages: AIChatMessage[];
    systemPrompt: string;
    temperature?: number;
  }): Promise<AIChatResponse> {
    return this.provider.chat({
      messages: [{ content: systemPrompt, role: "system" }, ...messages],
      model: env.AI_MODEL,
      temperature,
    });
  }

  async chat({
    context = [],
    messages,
  }: {
    context?: AIContextItem[];
    messages: AIChatMessage[];
  }): Promise<AIChatResponse> {
    const systemPrompt = this.buildSystemPrompt(context);
    return this.complete({ messages, systemPrompt, temperature: 0.4 });
  }

  private buildSystemPrompt(context: AIContextItem[]) {
    const prompt = getPrompt("studyAssistant").systemPrompt;

    if (context.length === 0) {
      return prompt;
    }

    const contextText = context
      .map((item) => `Source: ${item.source}\nTitle: ${item.title}\n${item.content}`)
      .join("\n\n---\n\n");

    return `${prompt}\n\nUse this optional context only when relevant:\n\n${contextText}`;
  }
}

export const aiService = new AIService(createAIProvider());
