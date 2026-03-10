import { AggregateRoot } from './aggregate-root'
import { Message } from './message'
import { Completion } from './completion'
import type {
  TokenUsage,
  Role,
  Content,
  ConversationConfig,
  ToolCall,
} from './types'

/**
 * 对话聚合根
 *
 * 管理对话的生命周期、消息列表和补全请求。
 * 所有对消息和补全的操作都必须通过此聚合根进行。
 *
 * 不变量（业务规则）：
 * - 系统消息只能有一条，且必须在最前面
 * - 消息一旦添加，顺序不可变
 * - 同一时间只能有一个活跃的补全
 * - 已删除的对话不能进行任何操作
 */
export class Conversation extends AggregateRoot {
  readonly id: string
  private _messages: Message[]
  private _completions: Completion[]
  private _currentCompletion?: Completion
  private _provider: string
  private _model: string
  private _contextWindow: number
  protected _deleted: boolean
  readonly createdAt: Date
  protected _updatedAt: Date

  constructor(config?: ConversationConfig & { id?: string }) {
    super()
    this.id = config?.id ?? crypto.randomUUID()
    this._messages = []
    this._completions = []
    this._provider = config?.provider ?? 'openai'
    this._model = config?.model ?? 'gpt-4o'
    this._contextWindow = config?.contextWindow ?? 128000
    this._deleted = false
    this.createdAt = new Date()
    this._updatedAt = new Date()

    // 如果提供了系统提示词，添加系统消息
    if (config?.systemPrompt) {
      this._messages.push(
        new Message({ role: 'system', content: config.systemPrompt }),
      )
    }
  }

  // ============ 实现 AggregateRoot 抽象方法 ============

  protected markDeleted(): void {
    this._deleted = true
    this._touch()
  }

  protected touch(): void {
    this._updatedAt = new Date()
  }

  // ============ Getters ============

  get messages(): ReadonlyArray<Message> {
    return this._messages
  }

  get completions(): ReadonlyArray<Completion> {
    return this._completions
  }

  get currentCompletion(): Completion | undefined {
    return this._currentCompletion
  }

  get provider(): string {
    return this._provider
  }

  get model(): string {
    return this._model
  }

  get contextWindow(): number {
    return this._contextWindow
  }

  get isDeleted(): boolean {
    return this._deleted
  }

  get updatedAt(): Date {
    return this._updatedAt
  }

  /** 是否有活跃的补全 */
  get hasActiveCompletion(): boolean {
    return (
      this._currentCompletion !== undefined &&
      !this._currentCompletion.isFinished
    )
  }

  /** 获取累计 Token 使用量 */
  get totalTokenUsage(): TokenUsage {
    const completed = this._completions.filter((c) => c.usage)
    return {
      prompt: completed.reduce((sum, c) => sum + (c.usage?.prompt ?? 0), 0),
      completion: completed.reduce(
        (sum, c) => sum + (c.usage?.completion ?? 0),
        0,
      ),
      total: completed.reduce((sum, c) => sum + (c.usage?.total ?? 0), 0),
    }
  }

  /** 消息数量 */
  get messageCount(): number {
    return this._messages.length
  }

  /** 补全数量 */
  get completionCount(): number {
    return this._completions.length
  }

  // ============ 查询方法 ============

  /** 获取用于 API 调用的消息格式 */
  getApiMessages(): Array<{ role: Role; content: Content }> {
    return this._messages.map((m) => m.toApiFormat())
  }

  /** 获取最后一条消息 */
  getLastMessage(): Message | undefined {
    return this._messages[this._messages.length - 1]
  }

  /** 获取系统消息 */
  getSystemMessage(): Message | undefined {
    return this._messages.find((m) => m.isSystem())
  }

  /** 获取最后一条用户消息 */
  getLastUserMessage(): Message | undefined {
    for (let i = this._messages.length - 1; i >= 0; i--) {
      if (this._messages[i].isUser()) {
        return this._messages[i]
      }
    }
    return undefined
  }

  /** 根据ID获取消息 */
  getMessageById(id: string): Message | undefined {
    return this._messages.find((m) => m.id === id)
  }

  /** 根据ID获取补全 */
  getCompletionById(id: string): Completion | undefined {
    return this._completions.find((c) => c.id === id)
  }

  // ============ 命令方法 ============

  /** 添加用户消息 */
  addUserMessage(content: Content): Message {
    this._ensureNotDeleted()

    const message = new Message({ role: 'user', content })
    this._messages.push(message)
    this._touch()
    return message
  }

  /** 添加系统消息（只能在对话开始时添加） */
  addSystemMessage(content: string): Message {
    this._ensureNotDeleted()

    // 业务规则：只能有一个系统消息
    if (this._messages.some((m) => m.isSystem())) {
      throw new Error('System message already exists')
    }

    // 业务规则：系统消息必须在最前面
    if (this._messages.length > 0) {
      throw new Error('System message must be the first message')
    }

    const message = new Message({ role: 'system', content })
    this._messages.push(message)
    this._touch()
    return message
  }

  /** 添加助手消息（通常由补全完成后自动调用） */
  addAssistantMessage(content: Content): Message {
    this._ensureNotDeleted()

    const message = new Message({ role: 'assistant', content })
    this._messages.push(message)
    this._touch()
    return message
  }

  /** 添加工具结果消息 */
  addToolMessage(toolCallId: string, content: string): Message {
    this._ensureNotDeleted()

    const message = new Message({
      role: 'tool',
      content: JSON.stringify({ tool_call_id: toolCallId, content }),
    })
    this._messages.push(message)
    this._touch()
    return message
  }

  /** 请求补全 - 创建新的 Completion */
  requestCompletion(): Completion {
    this._ensureNotDeleted()

    // 业务规则：不能同时有多个活跃补全
    if (this.hasActiveCompletion) {
      throw new Error('Cannot request completion: another completion is in progress')
    }

    const completion = new Completion({
      model: this._model,
      provider: this._provider,
    })

    this._currentCompletion = completion
    this._completions.push(completion)
    this._touch()

    return completion
  }

  /** 流式接收内容块 */
  receiveStreamChunk(delta: string): void {
    this._ensureNotDeleted()

    if (!this._currentCompletion) {
      throw new Error('No active completion to receive chunk')
    }

    // 首次接收时启动流
    if (this._currentCompletion.status === 'pending') {
      this._currentCompletion.startStreaming()
    }

    this._currentCompletion.appendContent(delta)
  }

  /** 接收工具调用 */
  receiveToolCall(toolCall: ToolCall): void {
    this._ensureNotDeleted()

    if (!this._currentCompletion) {
      throw new Error('No active completion to receive tool call')
    }

    if (this._currentCompletion.status === 'pending') {
      this._currentCompletion.startStreaming()
    }

    this._currentCompletion.appendToolCall(toolCall)
  }

  /** 完成补全 - 创建助手消息 */
  finalizeCompletion(usage?: TokenUsage): Message {
    this._ensureNotDeleted()

    if (!this._currentCompletion) {
      throw new Error('No active completion to finalize')
    }

    // 如果还在流式中，先完成
    if (this._currentCompletion.status === 'streaming') {
      this._currentCompletion.complete(usage)
    }

    // 创建助手消息
    const assistantMessage = this.addAssistantMessage(
      this._currentCompletion.content,
    )

    this._currentCompletion = undefined
    this._touch()

    return assistantMessage
  }

  /** 取消当前补全 */
  cancelCompletion(): void {
    this._ensureNotDeleted()

    if (this._currentCompletion && !this._currentCompletion.isFinished) {
      this._currentCompletion.fail('Cancelled by user')
    }
    this._currentCompletion = undefined
    this._touch()
  }

  /** 切换模型提供商 */
  switchProvider(provider: string, model: string): void {
    this._ensureNotDeleted()
    this._provider = provider
    this._model = model
    this._touch()
  }

  /** 设置上下文窗口大小 */
  setContextWindow(size: number): void {
    this._ensureNotDeleted()
    if (size <= 0) {
      throw new Error('Context window must be positive')
    }
    this._contextWindow = size
    this._touch()
  }

  /** 软删除对话 */
  delete(): void {
    this._ensureNotDeleted()
    this._deleted = true
    this._touch()
  }

  /** 恢复已删除的对话 */
  restore(): void {
    this._deleted = false
    this._touch()
  }

  // ============ 私有方法 ============

  private _ensureNotDeleted(): void {
    if (this._deleted) {
      throw new Error('Cannot operate on deleted conversation')
    }
  }

  private _touch(): void {
    this._updatedAt = new Date()
  }

  // ============ 序列化 ============

  /** 从 JSON 恢复 */
  static fromJSON(json: Record<string, unknown>): Conversation {
    const conversation = new Conversation({
      id: json.id as string,
      provider: json.provider as string,
      model: json.model as string,
      contextWindow: json.contextWindow as number,
    })

    // 恢复消息
    conversation._messages = ((json.messages as Record<string, unknown>[]) ?? []).map(
      (m) => Message.fromJSON(m),
    )

    // 恢复补全
    conversation._completions = ((json.completions as Record<string, unknown>[]) ?? []).map(
      (c) => Completion.fromJSON(c),
    )

    // 恢复状态
    conversation._deleted = json.deleted as boolean
    conversation._updatedAt = json.updatedAt
      ? new Date(json.updatedAt as string)
      : conversation.createdAt

    // 注意：不恢复 _currentCompletion，因为流式状态无法持久化

    return conversation
  }

  /** 序列化为 JSON */
  toJSON(): Record<string, unknown> {
    return {
      id: this.id,
      messages: this._messages.map((m) => m.toJSON()),
      completions: this._completions.map((c) => c.toJSON()),
      provider: this._provider,
      model: this._model,
      contextWindow: this._contextWindow,
      deleted: this._deleted,
      createdAt: this.createdAt.toISOString(),
      updatedAt: this._updatedAt.toISOString(),
    }
  }
}
