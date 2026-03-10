import { BaseProviderAdapter } from '../adapter';
import type { Content, ProviderConfig, ModelCapabilities } from '../types';
import type { CompletionOptions, CompletionResult, StreamCallbacks } from '../provider';
/**
 * Ollama 提供商适配器
 *
 * 本地部署的模型服务，API 格式与 OpenAI 不同
 */
export declare class OllamaAdapter extends BaseProviderAdapter {
    readonly name = "ollama";
    readonly config: ProviderConfig;
    private readonly baseUrl;
    private _models;
    constructor(options: {
        baseUrl?: string;
    });
    /**
     * 获取可用模型列表
     */
    fetchModels(): Promise<string[]>;
    supportsModel(model: string): boolean;
    getConfig(): ProviderConfig;
    getModelCapabilities(model: string): ModelCapabilities;
    streamComplete(messages: Array<{
        role: string;
        content: Content;
    }>, model: string, callbacks: StreamCallbacks, options?: CompletionOptions): Promise<CompletionResult>;
    complete(messages: Array<{
        role: string;
        content: Content;
    }>, model: string, options?: CompletionOptions): Promise<CompletionResult>;
    /**
     * 构建 Ollama 请求体
     *
     * Ollama 使用不同的 API 格式，需要特殊处理
     */
    protected buildRequestBody(messages: Array<{
        role: string;
        content: Content;
    }>, model: string, options?: CompletionOptions, stream?: boolean): Record<string, unknown>;
}
//# sourceMappingURL=ollama.d.ts.map