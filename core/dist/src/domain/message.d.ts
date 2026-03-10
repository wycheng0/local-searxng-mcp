import type { Role, Content } from './types';
/**
 * 消息实体
 *
 * 表示对话中的单条消息，是不可变的。
 * 消息一旦创建，其内容和角色不能修改。
 */
export declare class Message {
    readonly id: string;
    readonly role: Role;
    readonly content: Content;
    readonly createdAt: Date;
    constructor(props: {
        id?: string;
        role: Role;
        content: Content;
        createdAt?: Date;
    });
    /** 是否为系统消息 */
    isSystem(): boolean;
    /** 是否为用户消息 */
    isUser(): boolean;
    /** 是否为助手消息 */
    isAssistant(): boolean;
    /** 是否为工具消息 */
    isTool(): boolean;
    /** 转换为 API 格式 */
    toApiFormat(): {
        role: Role;
        content: Content;
    };
    /** 获取文本内容（如果是字符串或文本部分） */
    getTextContent(): string;
    /** 从 JSON 恢复 */
    static fromJSON(json: Record<string, unknown>): Message;
    /** 序列化为 JSON */
    toJSON(): Record<string, unknown>;
}
//# sourceMappingURL=message.d.ts.map