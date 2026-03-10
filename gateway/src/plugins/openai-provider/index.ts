import { BaseProviderAdapter, OpenAIStreamParser, ToolCallAccumulator } from 'zeta-core'
import type {
  Content,
  TokenUsage,
  ProviderConfig,
  ModelCapabilities,
  CompletionOptions,
  CompletionResult,
  StreamCallbacks,
} from 'zeta-core'

/**
 * OpenAI Provider 插件
 *
 * 支持 GPT-4, GPT-4o, GPT-3.5 等模型
 */
class OpenAIProviderAdapter extends BaseProviderAdapter {
  readonly name = 'openai-provider'
  readonly config: ProviderConfig

  private readonly baseUrl: string
  private readonly apiKey: string

  constructor(options: { apiKey: string; baseUrl?: string }) {
    super()
    this.apiKey = options.apiKey
    this.baseUrl = options.baseUrl ?? 'https://api.openai.com/v1'
    this.config = {
      name: 'openai-provider',
      baseUrl: this.baseUrl,
      apiKey: this.apiKey,
      models: ['gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo', 'gpt-3.5-turbo'],
      capabilities: {
        vision: true,
        tools: true,
        streaming: true,
        maxTokens: 128000,
      },
    }
  }

  supportsModel(model: string): boolean {
    return this.config.models.some((m) => model.startsWith(m.split('-').slice(0, 2).join('-')))
  }

  getModelCapabilities(model: string): ModelCapabilities {
    const supportsVision = model.includes('gpt-4o') || model.includes('gpt-4-turbo')
    return {
      vision: supportsVision,
      tools: true,
      streaming: true,
      maxTokens: model.includes('gpt-4') ? 128000 : 16385,
    }
  }

  async streamComplete(
    messages: Array<{ role: string; content: Content }>,
    model: string,
    callbacks: StreamCallbacks,
    options?: CompletionOptions,
  ): Promise<CompletionResult> {
    const response = await this.makeRequest(
      `${this.baseUrl}/chat/completions`,
      this.buildRequestBody(messages, model, options, true),
      { Authorization: `Bearer ${this.apiKey}` },
    )

    const reader = response.body!.getReader()
    const parser = new OpenAIStreamParser()
    const toolCallAcc = new ToolCallAccumulator()

    let content = ''
    let finishReason = 'stop'
    let usage: TokenUsage | undefined

    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const chunk = this.decode(value)
        for (const parsed of parser.parse(chunk)) {
          if (parsed.delta) {
            content += parsed.delta
            callbacks.onContent?.(parsed.delta)
          }
          if (parsed.toolCalls) {
            for (const tc of parsed.toolCalls) {
              toolCallAcc.append(tc)
            }
          }
          if (parsed.finishReason) {
            finishReason = parsed.finishReason
          }
          if (parsed.usage) {
            usage = parsed.usage
          }
        }
      }
    } catch (error) {
      callbacks.onError?.(error as Error)
      throw error
    }

    const toolCalls = toolCallAcc.getToolCalls()
    if (toolCalls.length > 0) {
      finishReason = 'tool_calls'
      toolCalls.forEach((tc) => callbacks.onToolCall?.(tc))
    }

    if (!usage) {
      usage = {
        prompt: this.estimatePromptTokens(messages),
        completion: this.estimateTokens(content),
        total: 0,
      }
      usage.total = usage.prompt + usage.completion
    }

    callbacks.onComplete?.(usage)
    return {
      content,
      toolCalls: toolCalls.length > 0 ? toolCalls : undefined,
      usage,
      finishReason: finishReason as CompletionResult['finishReason'],
    }
  }

  async complete(
    messages: Array<{ role: string; content: Content }>,
    model: string,
    options?: CompletionOptions,
  ): Promise<CompletionResult> {
    const response = await this.makeRequest(
      `${this.baseUrl}/chat/completions`,
      this.buildRequestBody(messages, model, options, false),
      { Authorization: `Bearer ${this.apiKey}` },
    )

    const data = await response.json()
    const choice = data.choices[0]

    return {
      content: choice.message?.content ?? '',
      usage: data.usage ?? {
        prompt: this.estimatePromptTokens(messages),
        completion: this.estimateTokens(choice.message?.content ?? ''),
        total: 0,
      },
      finishReason: choice.finish_reason ?? 'stop',
    }
  }

  protected buildRequestBody(
    messages: Array<{ role: string; content: Content }>,
    model: string,
    options?: CompletionOptions,
    stream?: boolean,
  ): Record<string, unknown> {
    const body: Record<string, unknown> = {
      model,
      messages: messages.map((m) => ({ role: m.role, content: m.content })),
      stream,
    }
    if (options?.temperature !== undefined) body.temperature = options.temperature
    if (options?.maxTokens !== undefined) body.max_tokens = options.maxTokens
    if (options?.stopSequences) body.stop = options.stopSequences
    if (options?.tools) body.tools = options.tools
    if (stream) body.stream_options = { include_usage: true }
    return body
  }

  protected estimatePromptTokens(messages: Array<{ role: string; content: Content }>): number {
    let total = 0
    for (const msg of messages) {
      const content = typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content)
      total += this.estimateTokens(msg.role) + this.estimateTokens(content) + 4
    }
    return total
  }
}

/**
 * 插件初始化函数
 */
export async function init(container: unknown): Promise<BaseProviderAdapter> {
  const apiKey = process.env.OPENAI_API_KEY ?? 'dummy-key'
  const baseUrl = process.env.OPENAI_BASE_URL

  console.log('[openai-provider] Registered')

  return new OpenAIProviderAdapter({ apiKey, baseUrl })
}
