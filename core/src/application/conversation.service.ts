import type { Conversation, IConversationRepository, ConversationQueryOptions } from '../domain'

/**
 * 对话摘要
 */
export interface ConversationSummary {
  id: string
  provider: string
  model: string
  messageCount: number
  lastMessage?: string
  createdAt: Date
  updatedAt: Date
  isDeleted: boolean
}

/**
 * 对话查询应用服务
 *
 * 管理对话列表查询、用户对话管理等。
 */
export class ConversationQueryService {
  constructor(private conversationRepo: IConversationRepository) {}

  /**
   * 获取用户的对话列表
   */
  async listByUser(
    userId: string,
    options?: ConversationQueryOptions,
  ): Promise<ConversationSummary[]> {
    const conversations = await this.conversationRepo.findByUserId(userId, options)
    return conversations.map(this.toSummary)
  }

  /**
   * 获取对话详情
   */
  async getById(id: string): Promise<Conversation | null> {
    return this.conversationRepo.findById(id)
  }

  /**
   * 获取用户的对话数量
   */
  async countByUser(userId: string, includeDeleted = false): Promise<number> {
    return this.conversationRepo.countByUserId(userId, includeDeleted)
  }

  /**
   * 检查对话是否存在
   */
  async exists(id: string): Promise<boolean> {
    return this.conversationRepo.exists(id)
  }

  /**
   * 转换为摘要
   */
  private toSummary(conversation: Conversation): ConversationSummary {
    const lastMessage = conversation.getLastMessage()

    return {
      id: conversation.id,
      provider: conversation.provider,
      model: conversation.model,
      messageCount: conversation.messageCount,
      lastMessage: lastMessage?.getTextContent().slice(0, 100),
      createdAt: conversation.createdAt,
      updatedAt: conversation.updatedAt,
      isDeleted: conversation.isDeleted,
    }
  }
}

/**
 * 对话管理应用服务
 *
 * 管理对话的创建、更新、删除等操作。
 */
export class ConversationManagementService {
  constructor(private conversationRepo: IConversationRepository) {}

  /**
   * 保存对话
   */
  async save(conversation: Conversation): Promise<void> {
    await this.conversationRepo.save(conversation)
  }

  /**
   * 批量保存
   */
  async saveAll(conversations: Conversation[]): Promise<void> {
    await this.conversationRepo.saveAll(conversations)
  }

  /**
   * 物理删除对话
   */
  async deletePermanently(id: string): Promise<void> {
    await this.conversationRepo.delete(id)
  }

  /**
   * 软删除对话
   */
  async softDelete(id: string): Promise<Conversation> {
    const conversation = await this.conversationRepo.findById(id)
    if (!conversation) {
      throw new Error(`Conversation not found: ${id}`)
    }

    conversation.delete()
    await this.conversationRepo.save(conversation)
    return conversation
  }

  /**
   * 恢复已删除的对话
   */
  async restore(id: string): Promise<Conversation> {
    const conversation = await this.conversationRepo.findById(id)
    if (!conversation) {
      throw new Error(`Conversation not found: ${id}`)
    }

    conversation.restore()
    await this.conversationRepo.save(conversation)
    return conversation
  }

  /**
   * 清空用户的对话（谨慎使用）
   */
  async clearUserConversations(userId: string): Promise<void> {
    const conversations = await this.conversationRepo.findByUserId(userId, {
      includeDeleted: true,
    })

    for (const conversation of conversations) {
      await this.conversationRepo.delete(conversation.id)
    }
  }
}
