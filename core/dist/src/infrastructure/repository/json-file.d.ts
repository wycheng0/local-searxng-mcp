import { Conversation } from '../../domain';
import type { IConversationRepository } from '../../domain';
import { RepositoryBase } from './base';
/**
 * JSON 文件对话仓储
 *
 * 将对话持久化到文件系统，每个对话一个 JSON 文件。
 * 适用于单机部署和简单场景。
 */
export declare class JsonFileConversationRepository extends RepositoryBase<Conversation> implements IConversationRepository {
    private readonly dataDir;
    private readonly userIndex;
    constructor(dataDir?: string);
    save(conversation: Conversation): Promise<Conversation>;
    findById(id: string): Promise<Conversation | null>;
    exists(id: string): Promise<boolean>;
    delete(id: string): Promise<void>;
    saveAll(conversations: Conversation[]): Promise<Conversation[]>;
    clear(): Promise<void>;
    protected findIdsByUserId(userId: string): Promise<Set<string>>;
    protected findAllByIds(ids: Set<string>): Promise<Conversation[]>;
    /**
     * 关联对话到用户
     */
    linkConversationToUser(conversationId: string, userId: string): void;
    private ensureDataDir;
    private getFilePath;
    private getUserIndexPath;
    private loadUserIndex;
    private saveUserIndex;
}
//# sourceMappingURL=json-file.d.ts.map