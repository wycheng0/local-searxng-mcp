"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.init = void 0;
const zeta_core_1 = require("zeta-core");
/**
 * DeepSeek Provider 插件
 *
 * 支持 DeepSeek Chat 等模型
 */
class DeepSeekProviderAdapter extends zeta_core_1.BaseProviderAdapter {
    name = 'deepseek-provider';
    config;
    baseUrl;
    apiKey;
    constructor(options) {
        super();
        this.apiKey = options.apiKey;
        this.baseUrl = options.baseUrl ?? 'https://api.deepseek.com/v1';
        this.config = {
            name: 'deepseek-provider',
            baseUrl: this.baseUrl,
            apiKey: this.apiKey,
            models: ['deepseek-chat', 'deepseek-coder'],
            capabilities: {
                vision: false,
                tools: true,
                streaming: true,
                maxTokens: 32000,
            },
        };
    }
    supportsModel(model) {
        return this.config.models.some((m) => model.startsWith(m.split('-')[0]));
    }
    getModelCapabilities(model) {
        return {
            vision: false,
            tools: true,
            streaming: true,
            maxTokens: model.includes('coder') ? 32000 : 16000,
        };
    }
    async streamComplete(messages, model, callbacks, options) {
        const response = await this.makeRequest(`${this.baseUrl}/chat/completions`, this.buildRequestBody(messages, model, options, true), { Authorization: `Bearer ${this.apiKey}` });
        const reader = response.body.getReader();
        const parser = new zeta_core_1.OpenAIStreamParser();
        let content = '';
        let finishReason = 'stop';
        let usage;
        try {
            while (true) {
                const { done, value } = await reader.read();
                if (done)
                    break;
                const chunk = this.decode(value);
                for (const parsed of parser.parse(chunk)) {
                    if (parsed.delta) {
                        content += parsed.delta;
                        callbacks.onContent?.(parsed.delta);
                    }
                    if (parsed.finishReason) {
                        finishReason = parsed.finishReason;
                    }
                    if (parsed.usage) {
                        usage = parsed.usage;
                    }
                }
            }
        }
        catch (error) {
            callbacks.onError?.(error);
            throw error;
        }
        if (!usage) {
            usage = {
                prompt: this.estimatePromptTokens(messages),
                completion: this.estimateTokens(content),
                total: 0,
            };
            usage.total = usage.prompt + usage.completion;
        }
        callbacks.onComplete?.(usage);
        return { content, usage, finishReason: finishReason };
    }
    async complete(messages, model, options) {
        const response = await this.makeRequest(`${this.baseUrl}/chat/completions`, this.buildRequestBody(messages, model, options, false), { Authorization: `Bearer ${this.apiKey}` });
        const data = await response.json();
        const choice = data.choices[0];
        return {
            content: choice.message?.content ?? '',
            usage: data.usage ?? {
                prompt: this.estimatePromptTokens(messages),
                completion: this.estimateTokens(choice.message?.content ?? ''),
                total: 0,
            },
            finishReason: choice.finish_reason ?? 'stop',
        };
    }
    buildRequestBody(messages, model, options, stream) {
        const body = {
            model,
            messages: messages.map((m) => ({ role: m.role, content: m.content })),
            stream,
        };
        if (options?.temperature !== undefined)
            body.temperature = options.temperature;
        if (options?.maxTokens !== undefined)
            body.max_tokens = options.maxTokens;
        if (options?.stopSequences)
            body.stop = options.stopSequences;
        if (stream)
            body.stream_options = { include_usage: true };
        return body;
    }
    estimatePromptTokens(messages) {
        let total = 0;
        for (const msg of messages) {
            const content = typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content);
            total += this.estimateTokens(msg.role) + this.estimateTokens(content) + 4;
        }
        return total;
    }
}
/**
 * 插件初始化函数
 */
async function init(container) {
    const apiKey = process.env.DEEPSEEK_API_KEY ?? 'dummy-key';
    const baseUrl = process.env.DEEPSEEK_BASE_URL;
    console.log('[deepseek-provider] Registered');
    return new DeepSeekProviderAdapter({ apiKey, baseUrl });
}
exports.init = init;
//# sourceMappingURL=index.js.map