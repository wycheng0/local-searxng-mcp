import type {
  Content,
  TokenUsage,
  ProviderConfig,
  ModelCapabilities,
  Tool,
} from './types'
import type {
  IProviderService,
  CompletionOptions,
  CompletionResult,
  StreamCallbacks,
} from './provider'

/**
 * 提供商适配器基类
 *
 * 实现 IProviderService 接口，提供通用的请求构建、token 估算、SSE 解析等逻辑。
 * 子类只需实现具体的 API 调用逻辑。
 */
export abstract class BaseProviderAdapter implements IProviderService {
  /** 提供商名称 */
  abstract readonly name: string

  /** 提供商配置 */
  abstract readonly config: ProviderConfig

  // ============ IProviderService 接口实现 ============

  abstract streamComplete(
    messages: Array<{ role: string; content: Content }>,
    model: string,
    callbacks: StreamCallbacks,
    options?: CompletionOptions,
  ): Promise<CompletionResult>

  abstract complete(
    messages: Array<{ role: string; content: Content }>,
    model: string,
    options?: CompletionOptions,
  ): Promise<CompletionResult>

  abstract supportsModel(model: string): boolean

  abstract getModelCapabilities(model: string): ModelCapabilities

  /** 获取提供商配置 */
  getConfig(): ProviderConfig {
    return this.config
  }

  // ============ 公共方法 ============

  /**
   * 构建请求体
   *
   * @param messages 消息列表
   * @param model 模型名称
   * @param options 补全选项
   * @param stream 是否流式
   */
  protected buildRequestBody(
    messages: Array<{ role: string; content: Content }>,
    model: string,
    options?: CompletionOptions,
    stream = false,
  ): Record<string, unknown> {
    const body: Record<string, unknown> = {
      model,
      messages: messages.map((m) => ({
        role: m.role,
        content: this.normalizeContent(m.content),
      })),
      stream,
    }

    if (options?.temperature !== undefined) {
      body.temperature = options.temperature
    }
    if (options?.maxTokens !== undefined) {
      body.max_tokens = options.maxTokens
    }
    if (options?.stopSequences) {
      body.stop = options.stopSequences
    }
    if (options?.tools) {
      body.tools = this.normalizeTools(options.tools)
    }
    if (options?.frequencyPenalty !== undefined) {
      body.frequency_penalty = options.frequencyPenalty
    }
    if (options?.presencePenalty !== undefined) {
      body.presence_penalty = options.presencePenalty
    }
    if (options?.topP !== undefined) {
      body.top_p = options.topP
    }

    return body
  }

  /**
   * 估算提示词 token 数量
   */
  protected estimatePromptTokens(
    messages: Array<{ role: string; content: Content }>,
  ): number {
    let total = 0
    for (const msg of messages) {
      const content = this.contentToString(msg.content)
      // 角色名称 + 内容 + 开销 (4 tokens)
      total += this.estimateTokens(msg.role) + this.estimateTokens(content) + 4
    }
    return total
  }

  /**
   * 解析 SSE 行
   *
   * @param line SSE 行内容
   * @returns 解析后的事件和数据
   */
  protected parseSSE(line: string): { event?: string; data?: string } {
    const result: { event?: string; data?: string } = {}

    if (line.startsWith('event:')) {
      result.event = line.slice(6).trim()
    } else if (line.startsWith('data:')) {
      result.data = line.slice(5).trim()
    }

    return result
  }

  /**
   * 解析 SSE 数据块
   */
  protected *parseSSEData(chunk: string): Generator<string> {
    const lines = chunk.split('\n')
    for (const line of lines) {
      const trimmed = line.trim()
      if (trimmed.startsWith('data: ')) {
        const data = trimmed.slice(6).trim()
        if (data && data !== '[DONE]') {
          yield data
        }
      }
    }
  }

  /**
   * 解析 SSE 行（别名方法，兼容旧代码）
   */
  protected parseSSELines(chunk: string): Generator<string> {
    return this.parseSSEData(chunk)
  }

  /**
   * 解析 NDJSON 行（Ollama 格式）
   */
  protected *parseNDJsonLines(chunk: string): Generator<string> {
    const lines = chunk.split('\n')
    for (const line of lines) {
      const trimmed = line.trim()
      if (trimmed) {
        yield trimmed
      }
    }
  }

  /**
   * 解码 Uint8Array
   */
  protected decode(buffer: Uint8Array): string {
    return new TextDecoder().decode(buffer)
  }

  /**
   * 构建 HTTP 请求
   */
  protected async makeRequest(
    url: string,
    body: unknown,
    headers: Record<string, string> = {},
  ): Promise<Response> {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
      body: JSON.stringify(body),
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`${this.name} API error: ${response.status} - ${errorText}`)
    }

    return response
  }

  /**
   * 估算 token 数量
   *
   * 简单实现：英文约 4 字符 = 1 token，中文约 1.5 字符 = 1 token
   */
  protected estimateTokens(text: string): number {
    const chineseChars = (text.match(/[\u4e00-\u9fa5]/g) || []).length
    const otherChars = text.length - chineseChars
    return Math.ceil(chineseChars / 1.5 + otherChars / 4)
  }

  // ============ 私有辅助方法 ============

  /** 将内容转换为字符串 */
  private contentToString(content: Content): string {
    if (typeof content === 'string') {
      return content
    }
    // 多部分内容转换为字符串
    return content.map((part) => part.text ?? '').join('')
  }

  /** 标准化内容格式 */
  private normalizeContent(content: Content): unknown {
    if (typeof content === 'string') {
      return content
    }
    // 多部分内容保持原格式
    return content
  }

  /** 标准化工具格式 */
  private normalizeTools(tools: Tool[]): unknown {
    return tools
  }
}

/**
 * 流式解析结果
 */
export interface StreamParseResult {
  delta?: string
  toolCalls?: Array<{
    index: number
    id?: string
    name?: string
    arguments?: string
  }>
  finishReason?: string
  usage?: TokenUsage
}

/**
 * OpenAI 格式的流式响应解析器
 */
export class OpenAIStreamParser {
  private buffer = ''

  /** 添加数据块并解析 */
  parse(chunk: string): Generator<StreamParseResult> {
    const self = this
    return (function* () {
      self.buffer += chunk

      const lines = self.buffer.split('\n')
      self.buffer = lines.pop() ?? ''

      for (const line of lines) {
        const trimmed = line.trim()
        if (!trimmed.startsWith('data: ')) continue

        const data = trimmed.slice(6).trim()
        if (!data || data === '[DONE]') continue

        try {
          const parsed = JSON.parse(data)
          const choice = parsed.choices?.[0]

          if (choice) {
            const result: StreamParseResult = {
              delta: choice.delta?.content,
              finishReason: choice.finish_reason,
              usage: parsed.usage,
            }

            if (choice.delta?.tool_calls) {
              result.toolCalls = choice.delta.tool_calls.map((tc: any) => ({
                index: tc.index,
                id: tc.id,
                name: tc.function?.name,
                arguments: tc.function?.arguments,
              }))
            }

            yield result
          }
        } catch {
          // 忽略解析错误，继续处理
        }
      }
    })()
  }

  /** 重置解析器状态 */
  reset(): void {
    this.buffer = ''
  }
}

/**
 * 工具调用累加器
 *
 * 用于处理流式返回的工具调用，因为工具调用的参数是分块返回的。
 */
export class ToolCallAccumulator {
  private toolCalls = new Map<
    number,
    { id: string; name: string; arguments: string }
  >()

  /** 添加工具调用块 */
  append(
    chunk: {
      index: number
      id?: string
      name?: string
      arguments?: string
    },
  ): void {
    const existing =
      this.toolCalls.get(chunk.index) ?? {
        id: '',
        name: '',
        arguments: '',
      }

    if (chunk.id) existing.id = chunk.id
    if (chunk.name) existing.name = chunk.name
    if (chunk.arguments) existing.arguments += chunk.arguments

    this.toolCalls.set(chunk.index, existing)
  }

  /** 获取完整的工具调用列表 */
  getToolCalls(): Array<{
    id: string
    type: 'function'
    function: { name: string; arguments: string }
  }> {
    return Array.from(this.toolCalls.values())
      .filter((tc) => tc.id && tc.name)
      .map((tc) => ({
        id: tc.id,
        type: 'function' as const,
        function: {
          name: tc.name,
          arguments: tc.arguments,
        },
      }))
  }

  /** 重置 */
  reset(): void {
    this.toolCalls.clear()
  }
}
