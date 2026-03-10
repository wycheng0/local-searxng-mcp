"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.init = void 0;
const zeta_core_1 = require("zeta-core");
/**
 * OpenAI Provider 插件
 *
 * 支持 GPT-4, GPT-4o, GPT-3.5 等模型
 */
class OpenAIProviderAdapter extends zeta_core_1.BaseProviderAdapter {
    name = 'openai-provider';
    config;
    baseUrl;
    apiKey;
    constructor(options) {
        super();
        this.apiKey = options.apiKey;
        this.baseUrl = options.baseUrl ?? 'https://api.openai.com/v1';
        this.config = {
            name: 'openai-provider',
            baseUrl: this.baseUrl,
            apiKey: this.apiKey,
            models: ['gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo', 'gpt-3.5-turbo'],
            capabilities: {
                vision: true,
                tools: true,
                streaming: true,
                maxTokens: 128000,
            },
        };
    }
    supportsModel(model) {
        return this.config.models.some((m) => model.startsWith(m.split('-').slice(0, 2).join('-')));
    }
    getModelCapabilities(model) {
        const supportsVision = model.includes('gpt-4o') || model.includes('gpt-4-turbo');
        return {
            vision: supportsVision,
            tools: true,
            streaming: true,
            maxTokens: model.includes('gpt-4') ? 128000 : 16385,
        };
    }
    async streamComplete(messages, model, callbacks, options) {
        const response = await this.makeRequest(`${this.baseUrl}/chat/completions`, this.buildRequestBody(messages, model, options, true), { Authorization: `Bearer ${this.apiKey}` });
        const reader = response.body.getReader();
        const parser = new zeta_core_1.OpenAIStreamParser();
        const toolCallAcc = new zeta_core_1.ToolCallAccumulator();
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
                    if (parsed.toolCalls) {
                        for (const tc of parsed.toolCalls) {
                            toolCallAcc.append(tc);
                        }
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
        const toolCalls = toolCallAcc.getToolCalls();
        if (toolCalls.length > 0) {
            finishReason = 'tool_calls';
            toolCalls.forEach((tc) => callbacks.onToolCall?.(tc));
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
        return {
            content,
            toolCalls: toolCalls.length > 0 ? toolCalls : undefined,
            usage,
            finishReason: finishReason,
        };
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
        if (options?.tools)
            body.tools = options.tools;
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
    const apiKey = process.env.OPENAI_API_KEY ?? 'dummy-key';
    const baseUrl = process.env.OPENAI_BASE_URL;
    console.log('[openai-provider] Registered');
    return new OpenAIProviderAdapter({ apiKey, baseUrl });
}
exports.init = init;
//# sourceMappingURL=index.js.map