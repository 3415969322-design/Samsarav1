# Samsara AI Roadmap

AI is treated as an infrastructure capability rather than a standalone chat product.

Planned AI intents:

- Study assistant

Phase 5 establishes the runtime AI boundary:

- `src/lib/ai/service.ts` is the single entry point for model calls.
- `src/lib/ai/providers/*` contains provider implementations.
- `src/lib/ai/prompts.ts` is the central prompt library.
- `src/features/exam/generator.ts` uses the provider boundary for optional question generation.

The exam module falls back to deterministic source-based generation when no external model is configured. Set `AI_PROVIDER="openai-compatible"` and configure `AI_API_KEY`, `AI_BASE_URL`, and `AI_MODEL` to enable model-assisted question generation.

The former AI Workbench and general-purpose chat UI have been removed. Existing `AIHistory` database records remain preserved for compatibility.
