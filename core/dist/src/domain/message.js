"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Message = void 0;
/**
 * 消息实体
 *
 * 表示对话中的单条消息，是不可变的。
 * 消息一旦创建，其内容和角色不能修改。
 */
class Message {
    id;
    role;
    content;
    createdAt;
    constructor(props) {
        this.id = props.id ?? crypto.randomUUID();
        this.role = props.role;
        this.content = props.content;
        this.createdAt = props.createdAt ?? new Date();
    }
    /** 是否为系统消息 */
    isSystem() {
        return this.role === 'system';
    }
    /** 是否为用户消息 */
    isUser() {
        return this.role === 'user';
    }
    /** 是否为助手消息 */
    isAssistant() {
        return this.role === 'assistant';
    }
    /** 是否为工具消息 */
    isTool() {
        return this.role === 'tool';
    }
    /** 转换为 API 格式 */
    toApiFormat() {
        return {
            role: this.role,
            content: this.content,
        };
    }
    /** 获取文本内容（如果是字符串或文本部分） */
    getTextContent() {
        if (typeof this.content === 'string') {
            return this.content;
        }
        const textParts = this.content
            .filter((part) => part.type === 'text')
            .map((part) => part.text ?? '');
        return textParts.join('');
    }
    /** 从 JSON 恢复 */
    static fromJSON(json) {
        return new Message({
            id: json.id,
            role: json.role,
            content: json.content,
            createdAt: json.createdAt ? new Date(json.createdAt) : undefined,
        });
    }
    /** 序列化为 JSON */
    toJSON() {
        return {
            id: this.id,
            role: this.role,
            content: this.content,
            createdAt: this.createdAt.toISOString(),
        };
    }
}
exports.Message = Message;
//# sourceMappingURL=message.js.map