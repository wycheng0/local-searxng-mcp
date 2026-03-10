import type { TokenUsage, CompletionStatus, ToolCall } from './types'

/**
 * 补全实体
 *
 * 表示单次模型调用请求及其结果。
 * 管理流式输出的状态转换。
 */
export class Completion {
  readonly id: string
  readonly model: string
  readonly provider: string
  private _status: CompletionStatus
  private _content: string
  private _toolCalls: ToolCall[]
  private _usage?: TokenUsage
  private _error?: string
  readonly createdAt: Date
  finishedAt?: Date

  constructor(props: {
    id?: string
    model: string
    provider: string
    createdAt?: Date
  }) {
    this.id = props.id ?? crypto.randomUUID()
    this.model = props.model
    this.provider = props.provider
    this._status = 'pending'
    this._content = ''
    this._toolCalls = []
    this.createdAt = props.createdAt ?? new Date()
  }

  // ============ Getters ============

  get status(): CompletionStatus {
    return this._status
  }

  get content(): string {
    return this._content
  }

  get toolCalls(): ReadonlyArray<ToolCall> {
    return this._toolCalls
  }

  get usage(): TokenUsage | undefined {
    return this._usage
  }

  get error(): string | undefined {
    return this._error
  }

  get isFinished(): boolean {
    return this._status === 'completed' || this._status === 'failed'
  }

  // ============ 状态变更方法 ============

  /** 开始流式输出 */
  startStreaming(): void {
    if (this._status !== 'pending') {
      throw new Error(`Cannot start streaming: current status is ${this._status}`)
    }
    this._status = 'streaming'
  }

  /** 追加内容块 */
  appendContent(delta: string): void {
    if (this._status !== 'streaming') {
      throw new Error('Cannot append content: completion is not streaming')
    }
    this._content += delta
  }

  /** 追加工具调用 */
  appendToolCall(toolCall: ToolCall): void {
    if (this._status !== 'streaming') {
      throw new Error('Cannot append tool call: completion is not streaming')
    }
    this._toolCalls.push(toolCall)
  }

  /** 正常完成 */
  complete(usage?: TokenUsage): void {
    if (this._status !== 'streaming') {
      throw new Error(`Cannot complete: current status is ${this._status}`)
    }
    this._status = 'completed'
    this._usage = usage
    this.finishedAt = new Date()
  }

  /** 失败 */
  fail(error: string): void {
    this._status = 'failed'
    this._error = error
    this.finishedAt = new Date()
  }

  // ============ 序列化 ============

  /** 从 JSON 恢复 */
  static fromJSON(json: Record<string, unknown>): Completion {
    const completion = new Completion({
      id: json.id as string,
      model: json.model as string,
      provider: json.provider as string,
      createdAt: json.createdAt ? new Date(json.createdAt as string) : undefined,
    })

    // 恢复状态
    completion._status = (json.status as CompletionStatus) ?? 'pending'
    completion._content = (json.content as string) ?? ''
    completion._toolCalls = (json.toolCalls as ToolCall[]) ?? []
    completion._usage = json.usage as TokenUsage | undefined
    completion._error = json.error as string | undefined
    completion.finishedAt = json.finishedAt
      ? new Date(json.finishedAt as string)
      : undefined

    return completion
  }

  /** 序列化为 JSON */
  toJSON(): Record<string, unknown> {
    return {
      id: this.id,
      model: this.model,
      provider: this.provider,
      status: this._status,
      content: this._content,
      toolCalls: this._toolCalls,
      usage: this._usage,
      error: this._error,
      createdAt: this.createdAt.toISOString(),
      finishedAt: this.finishedAt?.toISOString(),
    }
  }
}
