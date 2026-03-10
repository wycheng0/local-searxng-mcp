"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConversationManagementService = exports.ConversationQueryService = void 0;
/**
 * 对话查询应用服务
 *
 * 管理对话列表查询、用户对话管理等。
 */
class ConversationQueryService {
    conversationRepo;
    constructor(conversationRepo) {
        this.conversationRepo = conversationRepo;
    }
    /**
     * 获取用户的对话列表
     */
    async listByUser(userId, options) {
        const conversations = await this.conversationRepo.findByUserId(userId, options);
        return conversations.map(this.toSummary);
    }
    /**
     * 获取对话详情
     */
    async getById(id) {
        return this.conversationRepo.findById(id);
    }
    /**
     * 获取用户的对话数量
     */
    async countByUser(userId, includeDeleted = false) {
        return this.conversationRepo.countByUserId(userId, includeDeleted);
    }
    /**
     * 检查对话是否存在
     */
    async exists(id) {
        return this.conversationRepo.exists(id);
    }
    /**
     * 转换为摘要
     */
    toSummary(conversation) {
        const lastMessage = conversation.getLastMessage();
        return {
            id: conversation.id,
            provider: conversation.provider,
            model: conversation.model,
            messageCount: conversation.messageCount,
            lastMessage: lastMessage?.getTextContent().slice(0, 100),
            createdAt: conversation.createdAt,
            updatedAt: conversation.updatedAt,
            isDeleted: conversation.isDeleted,
        };
    }
}
exports.ConversationQueryService = ConversationQueryService;
/**
 * 对话管理应用服务
 *
 * 管理对话的创建、更新、删除等操作。
 */
class ConversationManagementService {
    conversationRepo;
    constructor(conversationRepo) {
        this.conversationRepo = conversationRepo;
    }
    /**
     * 保存对话
     */
    async save(conversation) {
        await this.conversationRepo.save(conversation);
    }
    /**
     * 批量保存
     */
    async saveAll(conversations) {
        await this.conversationRepo.saveAll(conversations);
    }
    /**
     * 物理删除对话
     */
    async deletePermanently(id) {
        await this.conversationRepo.delete(id);
    }
    /**
     * 软删除对话
     */
    async softDelete(id) {
        const conversation = await this.conversationRepo.findById(id);
        if (!conversation) {
            throw new Error(`Conversation not found: ${id}`);
        }
        conversation.delete();
        await this.conversationRepo.save(conversation);
        return conversation;
    }
    /**
     * 恢复已删除的对话
     */
    async restore(id) {
        const conversation = await this.conversationRepo.findById(id);
        if (!conversation) {
            throw new Error(`Conversation not found: ${id}`);
        }
        conversation.restore();
        await this.conversationRepo.save(conversation);
        return conversation;
    }
    /**
     * 清空用户的对话（谨慎使用）
     */
    async clearUserConversations(userId) {
        const conversations = await this.conversationRepo.findByUserId(userId, {
            includeDeleted: true,
        });
        for (const conversation of conversations) {
            await this.conversationRepo.delete(conversation.id);
        }
    }
}
exports.ConversationManagementService = ConversationManagementService;
//# sourceMappingURL=conversation.service.js.map