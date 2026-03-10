import type { Content, TokenUsage, ProviderConfig, ModelCapabilities } from './types';
import type { IProviderService, CompletionOptions, CompletionResult, StreamCallbacks } from './provider';
/**
 * 提供商适配器基类
 *
 * 实现 IProviderService 接口，提供通用的请求构建、token 估算、SSE 解析等逻辑。
 * 子类只需实现具体的 API 调用逻辑。
 */
export declare abstract class BaseProviderAdapter implements IProviderService {
    /** 提供商名称 */
    abstract readonly name: string;
    /** 提供商配置 */
    abstract readonly config: ProviderConfig;
    abstract streamComplete(messages: Array<{
        role: string;
        content: Content;
    }>, model: string, callbacks: StreamCallbacks, options?: CompletionOptions): Promise<CompletionResult>;
    abstract complete(messages: Array<{
        role: string;
        content: Content;
    }>, model: string, options?: CompletionOptions): Promise<CompletionResult>;
    abstract supportsModel(model: string): boolean;
    abstract getModelCapabilities(model: string): ModelCapabilities;
    /** 获取提供商配置 */
    getConfig(): ProviderConfig;
    /**
     * 构建请求体
     *
     * @param messages 消息列表
     * @param model 模型名称
     * @param options 补全选项
     * @param stream 是否流式
     */
    protected buildRequestBody(messages: Array<{
        role: string;
        content: Content;
    }>, model: string, options?: CompletionOptions, stream?: boolean): Record<string, unknown>;
    /**
     * 估算提示词 token 数量
     */
    protected estimatePromptTokens(messages: Array<{
        role: string;
        content: Content;
    }>): number;
    /**
     * 解析 SSE 行
     *
     * @param line SSE 行内容
     * @returns 解析后的事件和数据
     */
    protected parseSSE(line: string): {
        event?: string;
        data?: string;
    };
    /**
     * 解析 SSE 数据块
     */
    protected parseSSEData(chunk: string): Generator<string>;
    /**
     * 解析 SSE 行（别名方法，兼容旧代码）
     */
    protected parseSSELines(chunk: string): Generator<string>;
    /**
     * 解析 NDJSON 行（Ollama 格式）
     */
    protected parseNDJsonLines(chunk: string): Generator<string>;
    /**
     * 解码 Uint8Array
     */
    protected decode(buffer: Uint8Array): string;
    /**
     * 构建 HTTP 请求
     */
    protected makeRequest(url: string, body: unknown, headers?: Record<string, string>): Promise<Response>;
    /**
     * 估算 token 数量
     *
     * 简单实现：英文约 4 字符 = 1 token，中文约 1.5 字符 = 1 token
     */
    protected estimateTokens(text: string): number;
    /** 将内容转换为字符串 */
    private contentToString;
    /** 标准化内容格式 */
    private normalizeContent;
    /** 标准化工具格式 */
    private normalizeTools;
}
/**
 * 流式解析结果
 */
export interface StreamParseResult {
    delta?: string;
    toolCalls?: Array<{
        index: number;
        id?: string;
        name?: string;
        arguments?: string;
    }>;
    finishReason?: string;
    usage?: TokenUsage;
}
/**
 * OpenAI 格式的流式响应解析器
 */
export declare class OpenAIStreamParser {
    private buffer;
    /** 添加数据块并解析 */
    parse(chunk: string): Generator<StreamParseResult>;
    /** 重置解析器状态 */
    reset(): void;
}
/**
 * 工具调用累加器
 *
 * 用于处理流式返回的工具调用，因为工具调用的参数是分块返回的。
 */
export declare class ToolCallAccumulator {
    private toolCalls;
    /** 添加工具调用块 */
    append(chunk: {
        index: number;
        id?: string;
        name?: string;
        arguments?: string;
    }): void;
    /** 获取完整的工具调用列表 */
    getToolCalls(): Array<{
        id: string;
        type: 'function';
        function: {
            name: string;
            arguments: string;
        };
    }>;
    /** 重置 */
    reset(): void;
}
//# sourceMappingURL=adapter.d.ts.map