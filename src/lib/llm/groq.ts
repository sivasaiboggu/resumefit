import { LlmError, type LlmProvider, type LlmRequest } from "./index";

/**
 * Groq adapter (OpenAI-compatible chat completions endpoint).
 * Default model: openai/gpt-oss-20b, the free-tier default.
 *
 * gpt-oss models spend tokens on reasoning before they write the reply,
 * and those reasoning tokens count against max_tokens. Budgets of 400
 * or 800 return empty completions for JSON work; 4096 works. Do not
 * lower the default.
 *
 * The key comes from GROQ_API_KEY and is never logged or stored.
 */

export const GROQ_DEFAULT_MODEL = "openai/gpt-oss-20b";
export const GROQ_DEFAULT_MAX_TOKENS = 4096;

export class GroqProvider implements LlmProvider {
  readonly name = "groq";
  private readonly apiKey: string;
  private readonly model: string;

  constructor(apiKey: string, model: string = GROQ_DEFAULT_MODEL) {
    if (!apiKey) throw new LlmError("GROQ_API_KEY is not set", "groq");
    this.apiKey = apiKey;
    this.model = model;
  }

  async complete(req: LlmRequest): Promise<string> {
    const maxTokens = req.maxTokens ?? GROQ_DEFAULT_MAX_TOKENS;
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: this.model,
        messages: [
          { role: "system", content: req.system },
          { role: "user", content: req.user },
        ],
        temperature: req.temperature ?? 0.2,
        max_tokens: maxTokens,
        ...(req.jsonMode ? { response_format: { type: "json_object" } } : {}),
      }),
      signal: AbortSignal.timeout(90_000),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new LlmError(`Groq request failed (${res.status}): ${body.slice(0, 200)}`, "groq", res.status);
    }
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string | null } }>;
    };
    const content = data.choices?.[0]?.message?.content;
    if (!content) {
      throw new LlmError(
        "Groq returned an empty completion (the token budget was likely spent on reasoning; raise max_tokens)",
        "groq",
      );
    }
    return content;
  }
}

/** Build the configured provider from env, or null when no key is set. */
export function providerFromEnv(): LlmProvider | null {
  const key = process.env.GROQ_API_KEY;
  if (!key) return null;
  try {
    return new GroqProvider(key, process.env.GROQ_MODEL || GROQ_DEFAULT_MODEL);
  } catch {
    return null;
  }
}
