import { BaseProviderAdapter } from '../adapter';
import type { Content, ProviderConfig, ModelCapabilities } from '../types';
import type { CompletionOptions, CompletionResult, StreamCallbacks } from '../provider';
/**
 * OpenAI 提供商适配器
 *
 * 支持 GPT-4, GPT-4o, GPT-3.5 等模型
 */
export declare class OpenAIAdapter extends BaseProviderAdapter {
    readonly name = "openai";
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
    streamComplete(messages: Array<{
        role: string;
        content: Content;
    }>, model: string, callbacks: StreamCallbacks, options?: CompletionOptions): Promise<CompletionResult>;
    complete(messages: Array<{
        role: string;
        content: Content;
    }>, model: string, options?: CompletionOptions): Promise<CompletionResult>;
}
//# sourceMappingURL=openai.d.ts.map