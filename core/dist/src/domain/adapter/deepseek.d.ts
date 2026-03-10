import { BaseProviderAdapter } from '../adapter';
import type { Content, ProviderConfig, ModelCapabilities } from '../types';
import type { CompletionOptions, CompletionResult, StreamCallbacks } from '../provider';
/**
 * DeepSeek 提供商适配器
 *
 * API 兼容 OpenAI 格式，支持 deepseek-chat 和 deepseek-reasoner
 */
export declare class DeepSeekAdapter extends BaseProviderAdapter {
    readonly name = "deepseek";
    readonly config: ProviderConfig;
    private readonly baseUrl;
    private readonly apiKey;
    constructor(options: {
        apiKey: string;
        baseUrl?: string;
    });
    supportsModel(model: string): boolean;
    getConfig(): ProviderConfig;
    getModelCapabilities(model: string): ModelCapabilities;
    /**
     * 构建 DeepSeek 请求体
     *
     * 重写基类方法，处理 DeepSeek 特有的选项（如仅 deepseek-chat 支持工具）
     */
    protected buildRequestBody(messages: Array<{
        role: string;
        content: Content;
    }>, model: string, options?: CompletionOptions, stream?: boolean): Record<string, unknown>;
    streamComplete(messages: Array<{
        role: string;
        content: Content;
    }>, model: string, callbacks: StreamCallbacks, options?: CompletionOptions): Promise<CompletionResult>;
    complete(messages: Array<{
        role: string;
        content: Content;
    }>, model: string, options?: CompletionOptions): Promise<CompletionResult>;
}
//# sourceMappingURL=deepseek.d.ts.map