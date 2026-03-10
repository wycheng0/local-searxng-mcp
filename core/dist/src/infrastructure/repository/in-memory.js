"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InMemoryConversationRepository = void 0;
const domain_1 = require("../../domain");
const base_1 = require("./base");
/**
 * 内存对话仓储
 *
 * 用于测试和开发环境，数据存储在内存中。
 */
class InMemoryConversationRepository extends base_1.RepositoryBase {
    store = new Map();
    userConversations = new Map();
    // ============ 实现 IConversationRepository 接口 ============
    async save(conversation) {
        const json = JSON.stringify(conversation.toJSON());
        this.store.set(conversation.id, json);
        // 关联到用户（如果需要的话，这里简化处理）
        // 实际应用中需要从 conversation 获取 userId
        return conversation;
    }
    async findById(id) {
        const json = this.store.get(id);
        if (!json)
            return null;
        try {
            const data = JSON.parse(json);
            return domain_1.Conversation.fromJSON(data);
        }
        catch {
            return null;
        }
    }
    async exists(id) {
        return this.store.has(id);
    }
    async delete(id) {
        this.store.delete(id);
        // 从用户索引中移除
        for (const [_, conversationIds] of this.userConversations) {
            conversationIds.delete(id);
        }
    }
    async saveAll(conversations) {
        for (const conversation of conversations) {
            await this.save(conversation);
        }
        return conversations;
    }
    async clear() {
        this.store.clear();
        this.userConversations.clear();
    }
    // ============ 实现 RepositoryBase 抽象方法 ============
    async findIdsByUserId(userId) {
        return this.userConversations.get(userId) ?? new Set();
    }
    async findAllByIds(ids) {
        const conversations = [];
        for (const id of ids) {
            const conversation = await this.findById(id);
            if (conversation) {
                conversations.push(conversation);
            }
        }
        return conversations;
    }
    // ============ 测试辅助方法 ============
    /**
     * 关联对话到用户（测试用）
     */
    _linkConversationToUser(conversationId, userId) {
        if (!this.userConversations.has(userId)) {
            this.userConversations.set(userId, new Set());
        }
        this.userConversations.get(userId).add(conversationId);
    }
    /**
     * 获取存储大小（测试用）
     */
    _size() {
        return this.store.size;
    }
}
exports.InMemoryConversationRepository = InMemoryConversationRepository;
//# sourceMappingURL=in-memory.js.map