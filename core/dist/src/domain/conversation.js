"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Conversation = void 0;
const aggregate_root_1 = require("./aggregate-root");
const message_1 = require("./message");
const completion_1 = require("./completion");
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
class Conversation extends aggregate_root_1.AggregateRoot {
    id;
    _messages;
    _completions;
    _currentCompletion;
    _provider;
    _model;
    _contextWindow;
    _deleted;
    createdAt;
    _updatedAt;
    constructor(config) {
        super();
        this.id = config?.id ?? crypto.randomUUID();
        this._messages = [];
        this._completions = [];
        this._provider = config?.provider ?? 'openai';
        this._model = config?.model ?? 'gpt-4o';
        this._contextWindow = config?.contextWindow ?? 128000;
        this._deleted = false;
        this.createdAt = new Date();
        this._updatedAt = new Date();
        // 如果提供了系统提示词，添加系统消息
        if (config?.systemPrompt) {
            this._messages.push(new message_1.Message({ role: 'system', content: config.systemPrompt }));
        }
    }
    // ============ 实现 AggregateRoot 抽象方法 ============
    markDeleted() {
        this._deleted = true;
        this._touch();
    }
    touch() {
        this._updatedAt = new Date();
    }
    // ============ Getters ============
    get messages() {
        return this._messages;
    }
    get completions() {
        return this._completions;
    }
    get currentCompletion() {
        return this._currentCompletion;
    }
    get provider() {
        return this._provider;
    }
    get model() {
        return this._model;
    }
    get contextWindow() {
        return this._contextWindow;
    }
    get isDeleted() {
        return this._deleted;
    }
    get updatedAt() {
        return this._updatedAt;
    }
    /** 是否有活跃的补全 */
    get hasActiveCompletion() {
        return (this._currentCompletion !== undefined &&
            !this._currentCompletion.isFinished);
    }
    /** 获取累计 Token 使用量 */
    get totalTokenUsage() {
        const completed = this._completions.filter((c) => c.usage);
        return {
            prompt: completed.reduce((sum, c) => sum + (c.usage?.prompt ?? 0), 0),
            completion: completed.reduce((sum, c) => sum + (c.usage?.completion ?? 0), 0),
            total: completed.reduce((sum, c) => sum + (c.usage?.total ?? 0), 0),
        };
    }
    /** 消息数量 */
    get messageCount() {
        return this._messages.length;
    }
    /** 补全数量 */
    get completionCount() {
        return this._completions.length;
    }
    // ============ 查询方法 ============
    /** 获取用于 API 调用的消息格式 */
    getApiMessages() {
        return this._messages.map((m) => m.toApiFormat());
    }
    /** 获取最后一条消息 */
    getLastMessage() {
        return this._messages[this._messages.length - 1];
    }
    /** 获取系统消息 */
    getSystemMessage() {
        return this._messages.find((m) => m.isSystem());
    }
    /** 获取最后一条用户消息 */
    getLastUserMessage() {
        for (let i = this._messages.length - 1; i >= 0; i--) {
            if (this._messages[i].isUser()) {
                return this._messages[i];
            }
        }
        return undefined;
    }
    /** 根据ID获取消息 */
    getMessageById(id) {
        return this._messages.find((m) => m.id === id);
    }
    /** 根据ID获取补全 */
    getCompletionById(id) {
        return this._completions.find((c) => c.id === id);
    }
    // ============ 命令方法 ============
    /** 添加用户消息 */
    addUserMessage(content) {
        this._ensureNotDeleted();
        const message = new message_1.Message({ role: 'user', content });
        this._messages.push(message);
        this._touch();
        return message;
    }
    /** 添加系统消息（只能在对话开始时添加） */
    addSystemMessage(content) {
        this._ensureNotDeleted();
        // 业务规则：只能有一个系统消息
        if (this._messages.some((m) => m.isSystem())) {
            throw new Error('System message already exists');
        }
        // 业务规则：系统消息必须在最前面
        if (this._messages.length > 0) {
            throw new Error('System message must be the first message');
        }
        const message = new message_1.Message({ role: 'system', content });
        this._messages.push(message);
        this._touch();
        return message;
    }
    /** 添加助手消息（通常由补全完成后自动调用） */
    addAssistantMessage(content) {
        this._ensureNotDeleted();
        const message = new message_1.Message({ role: 'assistant', content });
        this._messages.push(message);
        this._touch();
        return message;
    }
    /** 添加工具结果消息 */
    addToolMessage(toolCallId, content) {
        this._ensureNotDeleted();
        const message = new message_1.Message({
            role: 'tool',
            content: JSON.stringify({ tool_call_id: toolCallId, content }),
        });
        this._messages.push(message);
        this._touch();
        return message;
    }
    /** 请求补全 - 创建新的 Completion */
    requestCompletion() {
        this._ensureNotDeleted();
        // 业务规则：不能同时有多个活跃补全
        if (this.hasActiveCompletion) {
            throw new Error('Cannot request completion: another completion is in progress');
        }
        const completion = new completion_1.Completion({
            model: this._model,
            provider: this._provider,
        });
        this._currentCompletion = completion;
        this._completions.push(completion);
        this._touch();
        return completion;
    }
    /** 流式接收内容块 */
    receiveStreamChunk(delta) {
        this._ensureNotDeleted();
        if (!this._currentCompletion) {
            throw new Error('No active completion to receive chunk');
        }
        // 首次接收时启动流
        if (this._currentCompletion.status === 'pending') {
            this._currentCompletion.startStreaming();
        }
        this._currentCompletion.appendContent(delta);
    }
    /** 接收工具调用 */
    receiveToolCall(toolCall) {
        this._ensureNotDeleted();
        if (!this._currentCompletion) {
            throw new Error('No active completion to receive tool call');
        }
        if (this._currentCompletion.status === 'pending') {
            this._currentCompletion.startStreaming();
        }
        this._currentCompletion.appendToolCall(toolCall);
    }
    /** 完成补全 - 创建助手消息 */
    finalizeCompletion(usage) {
        this._ensureNotDeleted();
        if (!this._currentCompletion) {
            throw new Error('No active completion to finalize');
        }
        // 如果还在流式中，先完成
        if (this._currentCompletion.status === 'streaming') {
            this._currentCompletion.complete(usage);
        }
        // 创建助手消息
        const assistantMessage = this.addAssistantMessage(this._currentCompletion.content);
        this._currentCompletion = undefined;
        this._touch();
        return assistantMessage;
    }
    /** 取消当前补全 */
    cancelCompletion() {
        this._ensureNotDeleted();
        if (this._currentCompletion && !this._currentCompletion.isFinished) {
            this._currentCompletion.fail('Cancelled by user');
        }
        this._currentCompletion = undefined;
        this._touch();
    }
    /** 切换模型提供商 */
    switchProvider(provider, model) {
        this._ensureNotDeleted();
        this._provider = provider;
        this._model = model;
        this._touch();
    }
    /** 设置上下文窗口大小 */
    setContextWindow(size) {
        this._ensureNotDeleted();
        if (size <= 0) {
            throw new Error('Context window must be positive');
        }
        this._contextWindow = size;
        this._touch();
    }
    /** 软删除对话 */
    delete() {
        this._ensureNotDeleted();
        this._deleted = true;
        this._touch();
    }
    /** 恢复已删除的对话 */
    restore() {
        this._deleted = false;
        this._touch();
    }
    // ============ 私有方法 ============
    _ensureNotDeleted() {
        if (this._deleted) {
            throw new Error('Cannot operate on deleted conversation');
        }
    }
    _touch() {
        this._updatedAt = new Date();
    }
    // ============ 序列化 ============
    /** 从 JSON 恢复 */
    static fromJSON(json) {
        const conversation = new Conversation({
            id: json.id,
            provider: json.provider,
            model: json.model,
            contextWindow: json.contextWindow,
        });
        // 恢复消息
        conversation._messages = (json.messages ?? []).map((m) => message_1.Message.fromJSON(m));
        // 恢复补全
        conversation._completions = (json.completions ?? []).map((c) => completion_1.Completion.fromJSON(c));
        // 恢复状态
        conversation._deleted = json.deleted;
        conversation._updatedAt = json.updatedAt
            ? new Date(json.updatedAt)
            : conversation.createdAt;
        // 注意：不恢复 _currentCompletion，因为流式状态无法持久化
        return conversation;
    }
    /** 序列化为 JSON */
    toJSON() {
        return {
            id: this.id,
            messages: this._messages.map((m) => m.toJSON()),
            completions: this._completions.map((c) => c.toJSON()),
            provider: this._provider,
            model: this._model,
            contextWindow: this._contextWindow,
            deleted: this._deleted,
            createdAt: this.createdAt.toISOString(),
            updatedAt: this._updatedAt.toISOString(),
        };
    }
}
exports.Conversation = Conversation;
//# sourceMappingURL=conversation.js.map