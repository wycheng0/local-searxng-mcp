"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.JsonFileConversationRepository = void 0;
const fs_1 = require("fs");
const path_1 = require("path");
const domain_1 = require("../../domain");
const base_1 = require("./base");
/**
 * JSON 文件对话仓储
 *
 * 将对话持久化到文件系统，每个对话一个 JSON 文件。
 * 适用于单机部署和简单场景。
 */
class JsonFileConversationRepository extends base_1.RepositoryBase {
    dataDir;
    userIndex = new Map();
    constructor(dataDir = './data/conversations') {
        super();
        this.dataDir = dataDir;
        this.ensureDataDir();
        this.loadUserIndex();
    }
    // ============ 实现 IConversationRepository 接口 ============
    async save(conversation) {
        const filePath = this.getFilePath(conversation.id);
        const json = JSON.stringify(conversation.toJSON(), null, 2);
        (0, fs_1.writeFileSync)(filePath, json, 'utf-8');
        return conversation;
    }
    async findById(id) {
        const filePath = this.getFilePath(id);
        if (!(0, fs_1.existsSync)(filePath))
            return null;
        try {
            const json = (0, fs_1.readFileSync)(filePath, 'utf-8');
            const data = JSON.parse(json);
            return domain_1.Conversation.fromJSON(data);
        }
        catch {
            return null;
        }
    }
    async exists(id) {
        return (0, fs_1.existsSync)(this.getFilePath(id));
    }
    async delete(id) {
        const filePath = this.getFilePath(id);
        if ((0, fs_1.existsSync)(filePath)) {
            (0, fs_1.unlinkSync)(filePath);
        }
        // 从用户索引中移除
        for (const [_, conversationIds] of this.userIndex) {
            conversationIds.delete(id);
        }
        this.saveUserIndex();
    }
    async saveAll(conversations) {
        for (const conversation of conversations) {
            await this.save(conversation);
        }
        return conversations;
    }
    async clear() {
        const files = (0, fs_1.readdirSync)(this.dataDir).filter((f) => f.endsWith('.json') && f !== '_user_index.json');
        for (const file of files) {
            (0, fs_1.unlinkSync)((0, path_1.join)(this.dataDir, file));
        }
        this.userIndex.clear();
        this.saveUserIndex();
    }
    // ============ 实现 RepositoryBase 抽象方法 ============
    async findIdsByUserId(userId) {
        return this.userIndex.get(userId) ?? new Set();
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
    // ============ 公共方法 ============
    /**
     * 关联对话到用户
     */
    linkConversationToUser(conversationId, userId) {
        if (!this.userIndex.has(userId)) {
            this.userIndex.set(userId, new Set());
        }
        this.userIndex.get(userId).add(conversationId);
        this.saveUserIndex();
    }
    // ============ 私有方法 ============
    ensureDataDir() {
        if (!(0, fs_1.existsSync)(this.dataDir)) {
            (0, fs_1.mkdirSync)(this.dataDir, { recursive: true });
        }
    }
    getFilePath(id) {
        return (0, path_1.join)(this.dataDir, `${id}.json`);
    }
    getUserIndexPath() {
        return (0, path_1.join)(this.dataDir, '_user_index.json');
    }
    loadUserIndex() {
        const indexPath = this.getUserIndexPath();
        if ((0, fs_1.existsSync)(indexPath)) {
            try {
                const json = (0, fs_1.readFileSync)(indexPath, 'utf-8');
                const data = JSON.parse(json);
                for (const [userId, conversationIds] of Object.entries(data)) {
                    this.userIndex.set(userId, new Set(conversationIds));
                }
            }
            catch {
                // 忽略错误
            }
        }
    }
    saveUserIndex() {
        const data = {};
        for (const [userId, conversationIds] of this.userIndex) {
            data[userId] = Array.from(conversationIds);
        }
        (0, fs_1.writeFileSync)(this.getUserIndexPath(), JSON.stringify(data, null, 2), 'utf-8');
    }
}
exports.JsonFileConversationRepository = JsonFileConversationRepository;
//# sourceMappingURL=json-file.js.map