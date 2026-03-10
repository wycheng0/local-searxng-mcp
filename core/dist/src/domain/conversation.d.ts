import { AggregateRoot } from './aggregate-root';
import { Message } from './message';
import { Completion } from './completion';
import type { TokenUsage, Role, Content, ConversationConfig, ToolCall } from './types';
/**
 * 对话聚合根
 *
 * 管理对话的生命周期、消息列表和补全请求。
 * 所有对消息和补全的操作都必须通过此聚合根进行。
 *
 * 不变量（业务规则）：
 * - 系统消息只能有一条，且必须在最前面
 * - 消息一旦添加，顺序不可变
 * - 同一时间只能有一个活跃的补全
 * - 已删除的对话不能进行任何操作
 */
export declare class Conversation extends AggregateRoot {
    readonly id: string;
    private _messages;
    private _completions;
    private _currentCompletion?;
    private _provider;
    private _model;
    private _contextWindow;
    protected _deleted: boolean;
    readonly createdAt: Date;
    protected _updatedAt: Date;
    constructor(config?: ConversationConfig & {
        id?: string;
    });
    protected markDeleted(): void;
    protected touch(): void;
    get messages(): ReadonlyArray<Message>;
    get completions(): ReadonlyArray<Completion>;
    get currentCompletion(): Completion | undefined;
    get provider(): string;
    get model(): string;
    get contextWindow(): number;
    get isDeleted(): boolean;
    get updatedAt(): Date;
    /** 是否有活跃的补全 */
    get hasActiveCompletion(): boolean;
    /** 获取累计 Token 使用量 */
    get totalTokenUsage(): TokenUsage;
    /** 消息数量 */
    get messageCount(): number;
    /** 补全数量 */
    get completionCount(): number;
    /** 获取用于 API 调用的消息格式 */
    getApiMessages(): Array<{
        role: Role;
        content: Content;
    }>;
    /** 获取最后一条消息 */
    getLastMessage(): Message | undefined;
    /** 获取系统消息 */
    getSystemMessage(): Message | undefined;
    /** 获取最后一条用户消息 */
    getLastUserMessage(): Message | undefined;
    /** 根据ID获取消息 */
    getMessageById(id: string): Message | undefined;
    /** 根据ID获取补全 */
    getCompletionById(id: string): Completion | undefined;
    /** 添加用户消息 */
    addUserMessage(content: Content): Message;
    /** 添加系统消息（只能在对话开始时添加） */
    addSystemMessage(content: string): Message;
    /** 添加助手消息（通常由补全完成后自动调用） */
    addAssistantMessage(content: Content): Message;
    /** 添加工具结果消息 */
    addToolMessage(toolCallId: string, content: string): Message;
    /** 请求补全 - 创建新的 Completion */
    requestCompletion(): Completion;
    /** 流式接收内容块 */
    receiveStreamChunk(delta: string): void;
    /** 接收工具调用 */
    receiveToolCall(toolCall: ToolCall): void;
    /** 完成补全 - 创建助手消息 */
    finalizeCompletion(usage?: TokenUsage): Message;
    /** 取消当前补全 */
    cancelCompletion(): void;
    /** 切换模型提供商 */
    switchProvider(provider: string, model: string): void;
    /** 设置上下文窗口大小 */
    setContextWindow(size: number): void;
    /** 软删除对话 */
    delete(): void;
    /** 恢复已删除的对话 */
    restore(): void;
    private _ensureNotDeleted;
    private _touch;
    /** 从 JSON 恢复 */
    static fromJSON(json: Record<string, unknown>): Conversation;
    /** 序列化为 JSON */
    toJSON(): Record<string, unknown>;
}
//# sourceMappingURL=conversation.d.ts.map