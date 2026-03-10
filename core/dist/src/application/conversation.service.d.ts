import type { Conversation, IConversationRepository, ConversationQueryOptions } from '../domain';
/**
 * 对话摘要
 */
export interface ConversationSummary {
    id: string;
    provider: string;
    model: string;
    messageCount: number;
    lastMessage?: string;
    createdAt: Date;
    updatedAt: Date;
    isDeleted: boolean;
}
/**
 * 对话查询应用服务
 *
 * 管理对话列表查询、用户对话管理等。
 */
export declare class ConversationQueryService {
    private conversationRepo;
    constructor(conversationRepo: IConversationRepository);
    /**
     * 获取用户的对话列表
     */
    listByUser(userId: string, options?: ConversationQueryOptions): Promise<ConversationSummary[]>;
    /**
     * 获取对话详情
     */
    getById(id: string): Promise<Conversation | null>;
    /**
     * 获取用户的对话数量
     */
    countByUser(userId: string, includeDeleted?: boolean): Promise<number>;
    /**
     * 检查对话是否存在
     */
    exists(id: string): Promise<boolean>;
    /**
     * 转换为摘要
     */
    private toSummary;
}
/**
 * 对话管理应用服务
 *
 * 管理对话的创建、更新、删除等操作。
 */
export declare class ConversationManagementService {
    private conversationRepo;
    constructor(conversationRepo: IConversationRepository);
    /**
     * 保存对话
     */
    save(conversation: Conversation): Promise<void>;
    /**
     * 批量保存
     */
    saveAll(conversations: Conversation[]): Promise<void>;
    /**
     * 物理删除对话
     */
    deletePermanently(id: string): Promise<void>;
    /**
     * 软删除对话
     */
    softDelete(id: string): Promise<Conversation>;
    /**
     * 恢复已删除的对话
     */
    restore(id: string): Promise<Conversation>;
    /**
     * 清空用户的对话（谨慎使用）
     */
    clearUserConversations(userId: string): Promise<void>;
}
//# sourceMappingURL=conversation.service.d.ts.map