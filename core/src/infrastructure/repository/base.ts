import type { AggregateRoot } from '../../domain'
import type { ConversationQueryOptions } from '../../domain'

/**
 * 仓储查询选项基类
 */
export interface RepositoryQueryOptions {
  /** 限制数量 */
  limit?: number
  /** 偏移量 */
  offset?: number
  /** 是否包含已删除 */
  includeDeleted?: boolean
  /** 排序字段 */
  orderBy?: string
  /** 排序方向 */
  orderDirection?: 'asc' | 'desc'
}

/**
 * 仓储基类
 *
 * 提供通用的仓储方法实现：
 * - findByUserId: 按用户ID查找
 * - countByUserId: 统计用户资源数量
 * - saveAll: 批量保存
 *
 * 子类只需实现抽象方法：
 * - findById: 按ID查找
 * - save: 保存单个实体
 * - delete: 删除实体
 *
 * @param T 聚合根类型
 */
export abstract class RepositoryBase<T extends AggregateRoot> {
  /**
   * 根据 ID 查找实体
   */
  abstract findById(id: string): Promise<T | null>

  /**
   * 保存实体
   */
  abstract save(entity: T): Promise<T>

  /**
   * 删除实体
   */
  abstract delete(id: string): Promise<void>

  /**
   * 根据用户 ID 查找实体列表
   *
   * 默认实现通过遍历用户索引来查找。
   * 子类可以覆盖以提供更高效的实现。
   */
  async findByUserId(
    userId: string,
    options?: ConversationQueryOptions,
  ): Promise<T[]> {
    const entities = await this.findAllByUserId(userId)
    return this.applyQueryOptions(entities, options)
  }

  /**
   * 统计用户拥有的实体数量
   *
   * 默认实现通过遍历用户索引来统计。
   * 子类可以覆盖以提供更高效的实现。
   */
  async countByUserId(userId: string, includeDeleted?: boolean): Promise<number> {
    const entityIds = await this.findIdsByUserId(userId)
    if (includeDeleted) {
      return entityIds.size
    }

    let count = 0
    for (const id of entityIds) {
      const entity = await this.findById(id)
      if (entity && !entity.isDeleted) {
        count++
      }
    }
    return count
  }

  /**
   * 批量保存实体
   */
  async saveAll(entities: T[]): Promise<T[]> {
    const savedEntities: T[] = []
    for (const entity of entities) {
      const saved = await this.save(entity)
      savedEntities.push(saved)
    }
    return savedEntities
  }

  // ============ 子类需要实现的辅助方法 ============

  /**
   * 查找用户拥有的所有实体 ID
   * 子类需要实现此方法以支持 findByUserId 和 countByUserId
   */
  protected abstract findIdsByUserId(userId: string): Promise<Set<string>>

  /**
   * 根据 ID 列表查找所有实体
   * 子类需要实现此方法以支持 findByUserId
   */
  protected abstract findAllByIds(ids: Set<string>): Promise<T[]>

  // ============ 公共辅助方法 ============

  /**
   * 根据用户 ID 查找所有实体（内部使用）
   */
  protected async findAllByUserId(userId: string): Promise<T[]> {
    const ids = await this.findIdsByUserId(userId)
    return this.findAllByIds(ids)
  }

  /**
   * 应用查询选项（排序和分页）
   */
  protected applyQueryOptions(
    entities: T[],
    options?: ConversationQueryOptions,
  ): T[] {
    // 过滤已删除
    let filtered = entities
    if (!options?.includeDeleted) {
      filtered = entities.filter((e) => !e.isDeleted)
    }

    // 排序
    const orderBy = options?.orderBy ?? 'updatedAt'
    const direction = options?.orderDirection ?? 'desc'
    filtered.sort((a, b) => {
      const aTime = orderBy === 'createdAt' ? a.createdAt.getTime() : a.updatedAt.getTime()
      const bTime = orderBy === 'createdAt' ? b.createdAt.getTime() : b.updatedAt.getTime()
      return direction === 'asc' ? aTime - bTime : bTime - aTime
    })

    // 分页
    const offset = options?.offset ?? 0
    const limit = options?.limit
    return limit !== undefined
      ? filtered.slice(offset, offset + limit)
      : filtered.slice(offset)
  }
}
