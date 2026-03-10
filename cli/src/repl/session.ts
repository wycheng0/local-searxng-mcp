/**
 * REPL 会话管理
 */

import type { ApiClient } from '../api'
import type { CliConfig } from '../config'
import type { SessionState } from '../types'

/**
 * REPL 会话
 */
export class REPLSession {
  private state: SessionState
  private api: ApiClient
  private config: CliConfig

  constructor(api: ApiClient, config: CliConfig) {
    this.api = api
    this.config = config
    this.state = {
      conversationId: null,
      provider: config.defaults.provider,
      model: config.defaults.model,
      messageCount: 0,
      createdAt: new Date(),
    }
  }

  /**
   * 初始化会话 - 获取或创建对话
   */
  async init(options?: {
    conversationId?: string
    model?: string
  }): Promise<void> {
    if (options?.conversationId) {
      // 使用现有对话
      try {
        const history = await this.api.getConversation(options.conversationId)
        this.state.conversationId = options.conversationId
        this.state.messageCount = history.messages.length
      } catch {
        // 对话不存在，创建新的
        await this.createNewConversation(options.model)
      }
    } else {
      // 创建新对话
      await this.createNewConversation(options?.model)
    }
  }

  /**
   * 创建新对话
   */
  async createNewConversation(model?: string): Promise<string> {
    const response = await this.api.createConversation({
      provider: this.config.defaults.provider,
      model: model ?? this.config.defaults.model,
    })

    this.state.conversationId = response.id
    this.state.provider = response.provider
    this.state.model = response.model
    this.state.messageCount = 0
    this.state.createdAt = new Date()

    return response.id
  }

  /**
   * 发送消息（流式）
   */
  async *sendMessage(
    content: string,
    options?: { temperature?: number; maxTokens?: number }
  ): AsyncGenerator<{ type: string; data: unknown }> {
    if (!this.state.conversationId) {
      await this.createNewConversation()
    }

    const stream = this.api.streamMessage(
      this.state.conversationId!,
      content,
      options
    )

    let contentReceived = false

    for await (const event of stream) {
      if (event.type === 'content') {
        contentReceived = true
      }

      if (event.type === 'done') {
        this.state.messageCount += 2 // user + assistant
      }

      yield event
    }
  }

  /**
   * 切换模型
   */
  async switchModel(provider: string, model: string): Promise<void> {
    if (this.state.conversationId) {
      await this.api.switchModel(
        this.state.conversationId,
        provider,
        model
      )
    }

    this.state.provider = provider
    this.state.model = model
  }

  /**
   * 获取当前状态
   */
  getState(): SessionState {
    return { ...this.state }
  }

  /**
   * 获取对话 ID
   */
  getConversationId(): string | null {
    return this.state.conversationId
  }

  /**
   * 设置对话 ID（用于切换对话）
   */
  async setConversationId(id: string): Promise<void> {
    const history = await this.api.getConversation(id)
    this.state.conversationId = id
    this.state.messageCount = history.messages.length
  }

  /**
   * 清空当前对话（创建新对话）
   */
  async clear(): Promise<void> {
    await this.createNewConversation()
  }
}
