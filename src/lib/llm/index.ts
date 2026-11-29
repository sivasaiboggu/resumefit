/**
 * Provider-agnostic LLM interface. The app only ever talks to this
 * interface; providers are adapters behind it. The default provider
 * is Groq (free tier, gpt-oss-20b). When no provider is configured,
 * the pipeline uses the deterministic rule-based rewriter instead.
 */

export interface LlmRequest {
  system: string;
  user: string;
  temperature?: number;
  /** Max completion tokens. gpt-oss spends tokens on reasoning first, so keep this at 4096 for JSON work. */
  maxTokens?: number;
  jsonMode?: boolean;
}

export interface LlmProvider {
  readonly name: string;
  complete(req: LlmRequest): Promise<string>;
}

export class LlmError extends Error {
  constructor(
    message: string,
    public readonly provider: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = "LlmError";
  }
}
