import type { AIChatRequest, AIChatResponse, AIProvider } from "@/lib/ai/types";

function latestUserMessage(request: AIChatRequest) {
  return [...request.messages].reverse().find((message) => message.role === "user");
}

export class LocalAIProvider implements AIProvider {
  readonly name = "local";

  async chat(request: AIChatRequest): Promise<AIChatResponse> {
    const message = latestUserMessage(request)?.content.trim() ?? "";
    const contextCount = request.context?.length ?? 0;
    const content = [
      "### External model not configured",
      "",
      message
        ? `I received your message:\n\n> ${message}`
        : "I did not receive a user message.",
      "",
      "The calling study feature should use its deterministic source-based fallback.",
      "",
      "- Provider calls stay behind `lib/ai`.",
      `- Context slots available in this request: ${contextCount}.`,
      "",
      "```ts",
      "type NextStep = \"configure-provider\" | \"use-source-fallback\";",
      "```",
    ].join("\n");

    return {
      content,
      model: "samsara-local",
      provider: this.name,
    };
  }
}
