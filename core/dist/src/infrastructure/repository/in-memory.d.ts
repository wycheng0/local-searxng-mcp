import { Conversation } from '../../domain';
import type { IConversationRepository } from '../../domain';
import { RepositoryBase } from './base';
/**
 * 内存对话仓储
 *
 * 用于测试和开发环境，数据存储在内存中。
 */
export declare class InMemoryConversationRepository extends RepositoryBase<Conversation> implements IConversationRepository {
    private store;
    private userConversations;
    save(conversation: Conversation): Promise<Conversation>;
    findById(id: string): Promise<Conversation | null>;
    exists(id: string): Promise<boolean>;
    delete(id: string): Promise<void>;
    saveAll(conversations: Conversation[]): Promise<Conversation[]>;
    clear(): Promise<void>;
    protected findIdsByUserId(userId: string): Promise<Set<string>>;
    protected findAllByIds(ids: Set<string>): Promise<Conversation[]>;
    /**
     * 关联对话到用户（测试用）
     */
    _linkConversationToUser(conversationId: string, userId: string): void;
    /**
     * 获取存储大小（测试用）
     */
    _size(): number;
}
//# sourceMappingURL=in-memory.d.ts.map