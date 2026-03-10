import type { Role, Content } from './types'

/**
 * 消息实体
 *
 * 表示对话中的单条消息，是不可变的。
 * 消息一旦创建，其内容和角色不能修改。
 */
export class Message {
  readonly id: string
  readonly role: Role
  readonly content: Content
  readonly createdAt: Date

  constructor(props: {
    id?: string
    role: Role
    content: Content
    createdAt?: Date
  }) {
    this.id = props.id ?? crypto.randomUUID()
    this.role = props.role
    this.content = props.content
    this.createdAt = props.createdAt ?? new Date()
  }

  /** 是否为系统消息 */
  isSystem(): boolean {
    return this.role === 'system'
  }

  /** 是否为用户消息 */
  isUser(): boolean {
    return this.role === 'user'
  }

  /** 是否为助手消息 */
  isAssistant(): boolean {
    return this.role === 'assistant'
  }

  /** 是否为工具消息 */
  isTool(): boolean {
    return this.role === 'tool'
  }

  /** 转换为 API 格式 */
  toApiFormat(): { role: Role; content: Content } {
    return {
      role: this.role,
      content: this.content,
    }
  }

  /** 获取文本内容（如果是字符串或文本部分） */
  getTextContent(): string {
    if (typeof this.content === 'string') {
      return this.content
    }

    const textParts = this.content
      .filter((part) => part.type === 'text')
      .map((part) => part.text ?? '')

    return textParts.join('')
  }

  /** 从 JSON 恢复 */
  static fromJSON(json: Record<string, unknown>): Message {
    return new Message({
      id: json.id as string,
      role: json.role as Role,
      content: json.content as Content,
      createdAt: json.createdAt ? new Date(json.createdAt as string) : undefined,
    })
  }

  /** 序列化为 JSON */
  toJSON(): Record<string, unknown> {
    return {
      id: this.id,
      role: this.role,
      content: this.content,
      createdAt: this.createdAt.toISOString(),
    }
  }
}
