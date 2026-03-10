import { Conversation, AggregateRoot } from '../../domain'
import type { IConversationRepository, ConversationQueryOptions } from '../../domain'
import { RepositoryBase } from './base'

/**
 * 内存对话仓储
 *
 * 用于测试和开发环境，数据存储在内存中。
 */
export class InMemoryConversationRepository
  extends RepositoryBase<Conversation>
  implements IConversationRepository
{
  private store = new Map<string, string>()
  private userConversations = new Map<string, Set<string>>()

  // ============ 实现 IConversationRepository 接口 ============

  async save(conversation: Conversation): Promise<Conversation> {
    const json = JSON.stringify(conversation.toJSON())
    this.store.set(conversation.id, json)

    // 关联到用户（如果需要的话，这里简化处理）
    // 实际应用中需要从 conversation 获取 userId
    return conversation
  }

  async findById(id: string): Promise<Conversation | null> {
    const json = this.store.get(id)
    if (!json) return null

    try {
      const data = JSON.parse(json)
      return Conversation.fromJSON(data)
    } catch {
      return null
    }
  }

  async exists(id: string): Promise<boolean> {
    return this.store.has(id)
  }

  async delete(id: string): Promise<void> {
    this.store.delete(id)

    // 从用户索引中移除
    for (const [_, conversationIds] of this.userConversations) {
      conversationIds.delete(id)
    }
  }

  async saveAll(conversations: Conversation[]): Promise<Conversation[]> {
    for (const conversation of conversations) {
      await this.save(conversation)
    }
    return conversations
  }

  async clear(): Promise<void> {
    this.store.clear()
    this.userConversations.clear()
  }

  // ============ 实现 RepositoryBase 抽象方法 ============

  protected async findIdsByUserId(userId: string): Promise<Set<string>> {
    return this.userConversations.get(userId) ?? new Set()
  }

  protected async findAllByIds(ids: Set<string>): Promise<Conversation[]> {
    const conversations: Conversation[] = []
    for (const id of ids) {
      const conversation = await this.findById(id)
      if (conversation) {
        conversations.push(conversation)
      }
    }
    return conversations
  }

  // ============ 测试辅助方法 ============

  /**
   * 关联对话到用户（测试用）
   */
  _linkConversationToUser(conversationId: string, userId: string): void {
    if (!this.userConversations.has(userId)) {
      this.userConversations.set(userId, new Set())
    }
    this.userConversations.get(userId)!.add(conversationId)
  }

  /**
   * 获取存储大小（测试用）
   */
  _size(): number {
    return this.store.size
  }
}
