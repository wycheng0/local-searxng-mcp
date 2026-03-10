import { Conversation } from './conversation';
/**
 * 对话查询选项
 */
export interface ConversationQueryOptions {
    /** 限制数量 */
    limit?: number;
    /** 偏移量 */
    offset?: number;
    /** 是否包含已删除 */
    includeDeleted?: boolean;
    /** 按更新时间排序（默认降序） */
    orderBy?: 'updatedAt' | 'createdAt';
    orderDirection?: 'asc' | 'desc';
}
/**
 * 对话仓储接口
 *
 * 负责对话聚合根的持久化。
 * 这是领域层定义的端口，由基础设施层实现。
 *
 * 注意：仓储只针对聚合根，不为 Message 或 Completion 单独建仓储。
 */
export interface IConversationRepository {
    /** 保存对话（新增或更新） */
    save(conversation: Conversation): Promise<Conversation>;
    /** 根据 ID 查找对话 */
    findById(id: string): Promise<Conversation | null>;
    /** 检查对话是否存在 */
    exists(id: string): Promise<boolean>;
    /** 删除对话（物理删除） */
    delete(id: string): Promise<void>;
    /** 根据用户 ID 查找对话列表 */
    findByUserId(userId: string, options?: ConversationQueryOptions): Promise<Conversation[]>;
    /** 获取用户的对话数量 */
    countByUserId(userId: string, includeDeleted?: boolean): Promise<number>;
    /** 批量保存 */
    saveAll(conversations: Conversation[]): Promise<Conversation[]>;
    /** 清空所有（仅用于测试） */
    clear(): Promise<void>;
}
/**
 * 事务接口
 *
 * 用于跨仓储的事务操作
 */
export interface IUnitOfWork {
    /** 开始事务 */
    begin(): Promise<void>;
    /** 提交事务 */
    commit(): Promise<void>;
    /** 回滚事务 */
    rollback(): Promise<void>;
    /** 在事务中执行 */
    runInTransaction<T>(fn: () => Promise<T>): Promise<T>;
}
/**
 * 事件存储接口
 *
 * 用于持久化领域事件（可选，用于事件溯源）
 */
export interface IDomainEvent {
    readonly type: string;
    readonly aggregateId: string;
    readonly aggregateType: string;
    readonly payload: Record<string, unknown>;
    readonly occurredAt: Date;
}
export interface IEventStore {
    /** 追加事件 */
    append(event: IDomainEvent): Promise<void>;
    /** 获取聚合的所有事件 */
    getEvents(aggregateId: string): Promise<IDomainEvent[]>;
    /** 订阅事件 */
    subscribe(eventType: string, handler: (event: IDomainEvent) => Promise<void>): void;
}
//# sourceMappingURL=repository.d.ts.map