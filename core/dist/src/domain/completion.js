"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Completion = void 0;
/**
 * 补全实体
 *
 * 表示单次模型调用请求及其结果。
 * 管理流式输出的状态转换。
 */
class Completion {
    id;
    model;
    provider;
    _status;
    _content;
    _toolCalls;
    _usage;
    _error;
    createdAt;
    finishedAt;
    constructor(props) {
        this.id = props.id ?? crypto.randomUUID();
        this.model = props.model;
        this.provider = props.provider;
        this._status = 'pending';
        this._content = '';
        this._toolCalls = [];
        this.createdAt = props.createdAt ?? new Date();
    }
    // ============ Getters ============
    get status() {
        return this._status;
    }
    get content() {
        return this._content;
    }
    get toolCalls() {
        return this._toolCalls;
    }
    get usage() {
        return this._usage;
    }
    get error() {
        return this._error;
    }
    get isFinished() {
        return this._status === 'completed' || this._status === 'failed';
    }
    // ============ 状态变更方法 ============
    /** 开始流式输出 */
    startStreaming() {
        if (this._status !== 'pending') {
            throw new Error(`Cannot start streaming: current status is ${this._status}`);
        }
        this._status = 'streaming';
    }
    /** 追加内容块 */
    appendContent(delta) {
        if (this._status !== 'streaming') {
            throw new Error('Cannot append content: completion is not streaming');
        }
        this._content += delta;
    }
    /** 追加工具调用 */
    appendToolCall(toolCall) {
        if (this._status !== 'streaming') {
            throw new Error('Cannot append tool call: completion is not streaming');
        }
        this._toolCalls.push(toolCall);
    }
    /** 正常完成 */
    complete(usage) {
        if (this._status !== 'streaming') {
            throw new Error(`Cannot complete: current status is ${this._status}`);
        }
        this._status = 'completed';
        this._usage = usage;
        this.finishedAt = new Date();
    }
    /** 失败 */
    fail(error) {
        this._status = 'failed';
        this._error = error;
        this.finishedAt = new Date();
    }
    // ============ 序列化 ============
    /** 从 JSON 恢复 */
    static fromJSON(json) {
        const completion = new Completion({
            id: json.id,
            model: json.model,
            provider: json.provider,
            createdAt: json.createdAt ? new Date(json.createdAt) : undefined,
        });
        // 恢复状态
        completion._status = json.status ?? 'pending';
        completion._content = json.content ?? '';
        completion._toolCalls = json.toolCalls ?? [];
        completion._usage = json.usage;
        completion._error = json.error;
        completion.finishedAt = json.finishedAt
            ? new Date(json.finishedAt)
            : undefined;
        return completion;
    }
    /** 序列化为 JSON */
    toJSON() {
        return {
            id: this.id,
            model: this.model,
            provider: this.provider,
            status: this._status,
            content: this._content,
            toolCalls: this._toolCalls,
            usage: this._usage,
            error: this._error,
            createdAt: this.createdAt.toISOString(),
            finishedAt: this.finishedAt?.toISOString(),
        };
    }
}
exports.Completion = Completion;
//# sourceMappingURL=completion.js.map