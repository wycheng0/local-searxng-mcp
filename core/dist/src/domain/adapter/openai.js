"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OpenAIAdapter = void 0;
const adapter_1 = require("../adapter");
/**
 * OpenAI 提供商适配器
 *
 * 支持 GPT-4, GPT-4o, GPT-3.5 等模型
 */
class OpenAIAdapter extends adapter_1.BaseProviderAdapter {
    name = 'openai';
    config;
    baseUrl;
    apiKey;
    constructor(options) {
        super();
        this.apiKey = options.apiKey;
        this.baseUrl = options.baseUrl ?? 'https://api.openai.com/v1';
        this.config = {
            name: 'openai',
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
    getConfig() {
        return this.config;
    }
    getModelCapabilities(model) {
        // GPT-4o 系列支持视觉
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
        const parser = new adapter_1.OpenAIStreamParser();
        const toolCallAcc = new adapter_1.ToolCallAccumulator();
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
        // 估算 usage（如果没有返回）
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
        const toolCalls = choice.message?.tool_calls?.map((tc) => ({
            id: tc.id,
            type: 'function',
            function: {
                name: tc.function.name,
                arguments: tc.function.arguments,
            },
        }));
        return {
            content: choice.message?.content ?? '',
            toolCalls,
            usage: data.usage ?? {
                prompt: this.estimatePromptTokens(messages),
                completion: this.estimateTokens(choice.message?.content ?? ''),
                total: 0,
            },
            finishReason: choice.finish_reason ?? 'stop',
        };
    }
}
exports.OpenAIAdapter = OpenAIAdapter;
//# sourceMappingURL=openai.js.map