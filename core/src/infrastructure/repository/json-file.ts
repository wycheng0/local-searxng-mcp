import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync, unlinkSync } from 'fs'
import { join } from 'path'
import { Conversation } from '../../domain'
import type { IConversationRepository, ConversationQueryOptions } from '../../domain'
import { RepositoryBase } from './base'

/**
 * JSON 文件对话仓储
 *
 * 将对话持久化到文件系统，每个对话一个 JSON 文件。
 * 适用于单机部署和简单场景。
 */
export class JsonFileConversationRepository
  extends RepositoryBase<Conversation>
  implements IConversationRepository
{
  private readonly dataDir: string
  private readonly userIndex = new Map<string, Set<string>>()

  constructor(dataDir: string = './data/conversations') {
    super()
    this.dataDir = dataDir
    this.ensureDataDir()
    this.loadUserIndex()
  }

  // ============ 实现 IConversationRepository 接口 ============

  async save(conversation: Conversation): Promise<Conversation> {
    const filePath = this.getFilePath(conversation.id)
    const json = JSON.stringify(conversation.toJSON(), null, 2)
    writeFileSync(filePath, json, 'utf-8')
    return conversation
  }

  async findById(id: string): Promise<Conversation | null> {
    const filePath = this.getFilePath(id)
    if (!existsSync(filePath)) return null

    try {
      const json = readFileSync(filePath, 'utf-8')
      const data = JSON.parse(json)
      return Conversation.fromJSON(data)
    } catch {
      return null
    }
  }

  async exists(id: string): Promise<boolean> {
    return existsSync(this.getFilePath(id))
  }

  async delete(id: string): Promise<void> {
    const filePath = this.getFilePath(id)
    if (existsSync(filePath)) {
      unlinkSync(filePath)
    }

    // 从用户索引中移除
    for (const [_, conversationIds] of this.userIndex) {
      conversationIds.delete(id)
    }
    this.saveUserIndex()
  }

  async saveAll(conversations: Conversation[]): Promise<Conversation[]> {
    for (const conversation of conversations) {
      await this.save(conversation)
    }
    return conversations
  }

  async clear(): Promise<void> {
    const files = readdirSync(this.dataDir).filter((f) => f.endsWith('.json') && f !== '_user_index.json')
    for (const file of files) {
      unlinkSync(join(this.dataDir, file))
    }
    this.userIndex.clear()
    this.saveUserIndex()
  }

  // ============ 实现 RepositoryBase 抽象方法 ============

  protected async findIdsByUserId(userId: string): Promise<Set<string>> {
    return this.userIndex.get(userId) ?? new Set()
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

  // ============ 公共方法 ============

  /**
   * 关联对话到用户
   */
  linkConversationToUser(conversationId: string, userId: string): void {
    if (!this.userIndex.has(userId)) {
      this.userIndex.set(userId, new Set())
    }
    this.userIndex.get(userId)!.add(conversationId)
    this.saveUserIndex()
  }

  // ============ 私有方法 ============

  private ensureDataDir(): void {
    if (!existsSync(this.dataDir)) {
      mkdirSync(this.dataDir, { recursive: true })
    }
  }

  private getFilePath(id: string): string {
    return join(this.dataDir, `${id}.json`)
  }

  private getUserIndexPath(): string {
    return join(this.dataDir, '_user_index.json')
  }

  private loadUserIndex(): void {
    const indexPath = this.getUserIndexPath()
    if (existsSync(indexPath)) {
      try {
        const json = readFileSync(indexPath, 'utf-8')
        const data = JSON.parse(json) as Record<string, string[]>
        for (const [userId, conversationIds] of Object.entries(data)) {
          this.userIndex.set(userId, new Set(conversationIds))
        }
      } catch {
        // 忽略错误
      }
    }
  }

  private saveUserIndex(): void {
    const data: Record<string, string[]> = {}
    for (const [userId, conversationIds] of this.userIndex) {
      data[userId] = Array.from(conversationIds)
    }
    writeFileSync(this.getUserIndexPath(), JSON.stringify(data, null, 2), 'utf-8')
  }
}
