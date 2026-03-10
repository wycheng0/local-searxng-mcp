import type { TokenUsage, CompletionStatus, ToolCall } from './types';
/**
 * 补全实体
 *
 * 表示单次模型调用请求及其结果。
 * 管理流式输出的状态转换。
 */
export declare class Completion {
    readonly id: string;
    readonly model: string;
    readonly provider: string;
    private _status;
    private _content;
    private _toolCalls;
    private _usage?;
    private _error?;
    readonly createdAt: Date;
    finishedAt?: Date;
    constructor(props: {
        id?: string;
        model: string;
        provider: string;
        createdAt?: Date;
    });
    get status(): CompletionStatus;
    get content(): string;
    get toolCalls(): ReadonlyArray<ToolCall>;
    get usage(): TokenUsage | undefined;
    get error(): string | undefined;
    get isFinished(): boolean;
    /** 开始流式输出 */
    startStreaming(): void;
    /** 追加内容块 */
    appendContent(delta: string): void;
    /** 追加工具调用 */
    appendToolCall(toolCall: ToolCall): void;
    /** 正常完成 */
    complete(usage?: TokenUsage): void;
    /** 失败 */
    fail(error: string): void;
    /** 从 JSON 恢复 */
    static fromJSON(json: Record<string, unknown>): Completion;
    /** 序列化为 JSON */
    toJSON(): Record<string, unknown>;
}
//# sourceMappingURL=completion.d.ts.map