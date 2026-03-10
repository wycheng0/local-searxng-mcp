import { Conversation, Message } from '../domain'
import type {
  Content,
  TokenUsage,
  IConversationRepository,
  IProviderService,
  CompletionOptions,
  ToolCall,
} from '../domain'

/**
 * 创建对话选项
 */
export interface CreateConversationOptions {
  provider?: string
  model?: string
  systemPrompt?: string
  contextWindow?: number
  userId?: string
}

/**
 * 发送消息选项
 */
export interface SendMessageOptions {
  conversationId: string
  content: Content
  completionOptions?: CompletionOptions
}

/**
 * 流式回调
 */
export interface ChatStreamCallbacks {
  onContent?: (delta: string) => void
  onToolCall?: (toolCall: ToolCall) => void
  onError?: (error: Error) => void
  onComplete?: (result: ChatResult) => void
}

/**
 * 聊天结果
 */
export interface ChatResult {
  conversationId: string
  messageId: string
  content: string
  toolCalls?: ToolCall[]
  usage: TokenUsage
  finishReason: string
}

/**
 * 聊天应用服务
 *
 * 编排对话的创建、消息发送、流式响应等用例。
 */
export class ChatService {
  constructor(
    private conversationRepo: IConversationRepository,
    private getProvider: (name: string) => IProviderService,
  ) {}

  /**
   * 创建新对话
   */
  async createConversation(options?: CreateConversationOptions): Promise<Conversation> {
    const conversation = new Conversation({
      provider: options?.provider ?? 'openai',
      model: options?.model,
      systemPrompt: options?.systemPrompt,
      contextWindow: options?.contextWindow,
    })

    await this.conversationRepo.save(conversation)
    return conversation
  }

  /**
   * 获取对话
   */
  async getConversation(id: string): Promise<Conversation> {
    const conversation = await this.conversationRepo.findById(id)
    if (!conversation) {
      throw new Error(`Conversation not found: ${id}`)
    }
    return conversation
  }

  /**
   * 发送消息（非流式）
   */
  async sendMessage(options: SendMessageOptions): Promise<ChatResult> {
    const conversation = await this._prepareConversation(options)

    // 调用模型
    const provider = this._getProvider(conversation.provider)

    const result = await provider.complete(
      conversation.getApiMessages(),
      conversation.model,
      options.completionOptions,
    )

    // 处理结果
    this._processCompletionResult(conversation, result)

    // 完成补全并持久化
    const assistantMessage = this._finalizeAndSave(conversation, result.usage)
    return this._persistAndBuildResult(conversation, assistantMessage, result)
  }

  /**
   * 发送消息（流式）
   */
  async sendMessageStream(
    options: SendMessageOptions,
    callbacks: ChatStreamCallbacks,
  ): Promise<ChatResult> {
    const conversation = await this._prepareConversation(options)

    // 获取提供商
    const provider = this._getProvider(conversation.provider)

    // 调用模型（流式）
    const result = await provider.streamComplete(
      conversation.getApiMessages(),
      conversation.model,
      {
        onContent: (delta) => {
          conversation.receiveStreamChunk(delta)
          callbacks.onContent?.(delta)
        },
        onToolCall: (toolCall) => {
          conversation.receiveToolCall(toolCall)
          callbacks.onToolCall?.(toolCall)
        },
        onError: (error) => {
          conversation.cancelCompletion()
          callbacks.onError?.(error)
        },
        onComplete: (usage) => {
          // 这里不调用 finalizeCompletion，因为还需要返回结果
        },
      },
      options.completionOptions,
    )

    // 完成补全
    const assistantMessage = this._finalizeAndSave(conversation, result.usage)

    // 持久化并构建结果
    const chatResult = await this._persistAndBuildResult(conversation, assistantMessage, result)
    callbacks.onComplete?.(chatResult)

    return chatResult
  }

  /**
   * 发送消息并返回 AsyncGenerator（便于 HTTP SSE 响应）
   */
  async *sendMessageGenerator(
    options: SendMessageOptions,
    completionOptions?: CompletionOptions,
  ): AsyncGenerator<{ type: 'content' | 'tool_call' | 'done'; data: unknown }> {
    const conversation = await this._prepareConversation(options)

    // 获取提供商
    const provider = this._getProvider(conversation.provider)

    // 用于收集结果
    let finalResult: ChatResult | null = null

    // 调用模型（流式）
    const resultPromise = provider.streamComplete(
      conversation.getApiMessages(),
      conversation.model,
      {
        onContent: (delta) => {
          conversation.receiveStreamChunk(delta)
        },
        onToolCall: (toolCall) => {
          conversation.receiveToolCall(toolCall)
        },
        onComplete: (usage) => {
          // 标记补全完成，让轮询循环可以退出
          const completion = conversation.currentCompletion!
          completion.complete(usage)
        },
      },
      completionOptions ?? options.completionOptions,
    )

    // 轮询当前补全状态并 yield 内容
    let lastContentLength = 0
    let lastToolCallCount = 0
    const completion = conversation.currentCompletion!

    // 简单的轮询机制
    let pollCount = 0
    while (!completion.isFinished) {
      pollCount++
      if (completion.content.length > lastContentLength) {
        const newContent = completion.content.slice(lastContentLength)
        lastContentLength = completion.content.length
        yield { type: 'content', data: newContent }
      }

      // 工具调用 - 只 yield 新增的
      if (completion.toolCalls.length > lastToolCallCount) {
        for (let i = lastToolCallCount; i < completion.toolCalls.length; i++) {
          yield { type: 'tool_call', data: completion.toolCalls[i] }
        }
        lastToolCallCount = completion.toolCalls.length
      }

      // 等待一小段时间
      await new Promise((resolve) => setTimeout(resolve, 16))
    }

    // 【修复截断问题】循环退出后，可能还有剩余内容未 yield
    // 当 isFinished 变为 true 时，可能有内容在最后一次检查后才写入
    // 另外，onComplete 回调可能是异步的，需要等待一下确保所有 onContent 都执行完
    await new Promise((resolve) => setTimeout(resolve, 50))
    
    if (completion.content.length > lastContentLength) {
      const newContent = completion.content.slice(lastContentLength)
      lastContentLength = completion.content.length
      yield { type: 'content', data: newContent }
    }

    // 同样检查工具调用的剩余内容
    if (completion.toolCalls.length > lastToolCallCount) {
      for (let i = lastToolCallCount; i < completion.toolCalls.length; i++) {
        yield { type: 'tool_call', data: completion.toolCalls[i] }
      }
    }
    // 当 isFinished 变为 true 时，可能有内容在最后一次检查后才写入
    if (completion.content.length > lastContentLength) {
      const newContent = completion.content.slice(lastContentLength)
      yield { type: 'content', data: newContent }
    }

    // 同样检查工具调用的剩余内容
    if (completion.toolCalls.length > lastToolCallCount) {
      for (let i = lastToolCallCount; i < completion.toolCalls.length; i++) {
        yield { type: 'tool_call', data: completion.toolCalls[i] }
      }
    }

    // 等待结果
    const result = await resultPromise

    // 完成补全
    const assistantMessage = this._finalizeAndSave(conversation, result.usage)

    // 持久化并构建结果
    finalResult = await this._persistAndBuildResult(conversation, assistantMessage, result)

    yield { type: 'done', data: finalResult }
  }

  /**
   * 准备对话：获取对话、添加用户消息、请求补全
   */
  private async _prepareConversation(options: SendMessageOptions): Promise<Conversation> {
    const conversation = await this.getConversation(options.conversationId)
    conversation.addUserMessage(options.content)
    conversation.requestCompletion()
    return conversation
  }

  /**
   * 获取 Provider 服务
   */
  private _getProvider(providerName: string): IProviderService {
    const provider = this.getProvider(providerName)
    if (!provider) {
      throw new Error(`Provider not found: ${providerName}`)
    }
    return provider
  }

  /**
   * 完成补全并持久化，返回聊天结果
   */
  private _finalizeAndSave(
    conversation: Conversation,
    usage: TokenUsage,
  ): Message {
    const assistantMessage = conversation.finalizeCompletion(usage)
    return assistantMessage
  }

  /**
   * 持久化并构建聊天结果
   */
  private async _persistAndBuildResult(
    conversation: Conversation,
    assistantMessage: Message,
    result: { content: string; toolCalls?: ToolCall[]; usage: TokenUsage; finishReason: string },
  ): Promise<ChatResult> {
    await this.conversationRepo.save(conversation)
    return this._buildChatResult(conversation, assistantMessage, result)
  }

  /**
   * 构建补全请求参数
   */
  private _buildCompletionRequest(
    conversation: Conversation,
    options?: CompletionOptions,
  ): { messages: Array<{ role: string; content: Content }>; model: string; options?: CompletionOptions } {
    return {
      messages: conversation.getApiMessages(),
      model: conversation.model,
      options,
    }
  }

  /**
   * 处理补全结果
   */
  private _processCompletionResult(
    conversation: Conversation,
    result: { toolCalls?: ToolCall[]; content?: string },
  ): void {
    if (result.toolCalls && result.toolCalls.length > 0) {
      for (const tc of result.toolCalls) {
        conversation.receiveToolCall(tc)
      }
    }
    if (result.content) {
      conversation.receiveStreamChunk(result.content)
    }
  }

  /**
   * 持久化消息
   */
  private async _persistMessage(
    conversation: Conversation,
    role: 'user' | 'assistant',
    content: Content,
  ): Promise<Message> {
    if (role === 'user') {
      conversation.addUserMessage(content)
    } else {
      conversation.addAssistantMessage(content)
    }
    await this.conversationRepo.save(conversation)
    return conversation.messages[conversation.messages.length - 1]
  }

  /**
   * 构建聊天结果
   */
  private _buildChatResult(
    conversation: Conversation,
    assistantMessage: Message,
    result: { content: string; toolCalls?: ToolCall[]; usage: TokenUsage; finishReason: string },
  ): ChatResult {
    return {
      conversationId: conversation.id,
      messageId: assistantMessage.id,
      content: result.content,
      toolCalls: result.toolCalls,
      usage: result.usage,
      finishReason: result.finishReason,
    }
  }

  /**
   * 删除对话
   */
  async deleteConversation(id: string): Promise<void> {
    const conversation = await this.getConversation(id)
    conversation.delete()
    await this.conversationRepo.save(conversation)
  }

  /**
   * 切换对话的模型
   */
  async switchModel(
    conversationId: string,
    provider: string,
    model: string,
  ): Promise<void> {
    const conversation = await this.getConversation(conversationId)
    conversation.switchProvider(provider, model)
    await this.conversationRepo.save(conversation)
  }

  /**
   * 获取对话历史
   */
  async getConversationHistory(id: string): Promise<{
    messages: Array<{
      id: string
      role: string
      content: string
      createdAt: Date
    }>
    completions: Array<{
      id: string
      model: string
      provider: string
      status: string
      createdAt: Date
    }>
  }> {
    const conversation = await this.getConversation(id)

    return {
      messages: conversation.messages.map((m) => ({
        id: m.id,
        role: m.role,
        content: m.getTextContent(),
        createdAt: m.createdAt,
      })),
      completions: conversation.completions.map((c) => ({
        id: c.id,
        model: c.model,
        provider: c.provider,
        status: c.status,
        createdAt: c.createdAt,
      })),
    }
  }
}
