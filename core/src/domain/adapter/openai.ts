import {
  BaseProviderAdapter,
  OpenAIStreamParser,
  ToolCallAccumulator,
} from '../adapter'
import type { Content, TokenUsage, ProviderConfig, ModelCapabilities } from '../types'
import type { CompletionOptions, CompletionResult, StreamCallbacks } from '../provider'

/**
 * OpenAI 提供商适配器
 *
 * 支持 GPT-4, GPT-4o, GPT-3.5 等模型
 */
export class OpenAIAdapter extends BaseProviderAdapter {
  readonly name = 'openai'
  readonly config: ProviderConfig

  private readonly baseUrl: string
  private readonly apiKey: string

  constructor(options: { apiKey: string; baseUrl?: string }) {
    super()
    this.apiKey = options.apiKey
    this.baseUrl = options.baseUrl ?? 'https://api.openai.com/v1'
    this.config = {
      name: 'openai',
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

  getConfig(): ProviderConfig {
    return this.config
  }

  getModelCapabilities(model: string): ModelCapabilities {
    // GPT-4o 系列支持视觉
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

    // 估算 usage（如果没有返回）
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

    const toolCalls: CompletionResult['toolCalls'] = choice.message?.tool_calls?.map(
      (tc: any) => ({
        id: tc.id,
        type: 'function' as const,
        function: {
          name: tc.function.name,
          arguments: tc.function.arguments,
        },
      }),
    )

    return {
      content: choice.message?.content ?? '',
      toolCalls,
      usage: data.usage ?? {
        prompt: this.estimatePromptTokens(messages),
        completion: this.estimateTokens(choice.message?.content ?? ''),
        total: 0,
      },
      finishReason: choice.finish_reason ?? 'stop',
    }
  }
}
