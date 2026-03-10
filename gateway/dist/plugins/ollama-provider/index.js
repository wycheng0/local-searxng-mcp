"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.init = void 0;
const zeta_core_1 = require("zeta-core");
/**
 * Ollama Provider 插件
 *
 * 支持本地 Ollama 模型
 */
class OllamaProviderAdapter extends zeta_core_1.BaseProviderAdapter {
    name = 'ollama-provider';
    config;
    baseUrl;
    constructor(options) {
        super();
        this.baseUrl = options.baseUrl ?? 'http://localhost:11434';
        this.config = {
            name: 'ollama-provider',
            baseUrl: this.baseUrl,
            apiKey: '',
            models: ['llama2', 'codellama', 'mistral', 'neural-chat'],
            capabilities: {
                vision: false,
                tools: false,
                streaming: true,
                maxTokens: 4096,
            },
        };
    }
    supportsModel(model) {
        return this.config.models.some((m) => model.startsWith(m.split('-')[0])) || model.startsWith('llama') || model.startsWith('mistral');
    }
    getModelCapabilities(model) {
        return {
            vision: false,
            tools: false,
            streaming: true,
            maxTokens: 4096,
        };
    }
    async streamComplete(messages, model, callbacks, options) {
        const response = await this.makeRequest(`${this.baseUrl}/api/chat`, {
            model,
            messages: messages.map((m) => ({ role: m.role, content: m.content })),
            stream: true,
        });
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let content = '';
        try {
            while (true) {
                const { done, value } = await reader.read();
                if (done)
                    break;
                const chunk = decoder.decode(value);
                for (const line of this.parseNDJsonLines(chunk)) {
                    try {
                        const data = JSON.parse(line);
                        const delta = data.message?.content;
                        if (delta) {
                            content += delta;
                            callbacks.onContent?.(delta);
                        }
                        if (data.done) {
                            callbacks.onComplete?.({ prompt: 0, completion: this.estimateTokens(content), total: 0 });
                            return { content, usage: { prompt: 0, completion: this.estimateTokens(content), total: 0 }, finishReason: 'stop' };
                        }
                    }
                    catch {
                        // Skip parse errors
                    }
                }
            }
        }
        catch (error) {
            callbacks.onError?.(error);
            throw error;
        }
        return { content, usage: { prompt: 0, completion: this.estimateTokens(content), total: 0 }, finishReason: 'stop' };
    }
    async complete(messages, model, options) {
        const response = await this.makeRequest(`${this.baseUrl}/api/chat`, {
            model,
            messages: messages.map((m) => ({ role: m.role, content: m.content })),
            stream: false,
        });
        const data = await response.json();
        const content = data.message?.content ?? '';
        return { content, usage: { prompt: 0, completion: this.estimateTokens(content), total: 0 }, finishReason: 'stop' };
    }
}
/**
 * 插件初始化函数
 */
async function init(container) {
    const baseUrl = process.env.OLLAMA_BASE_URL;
    console.log('[ollama-provider] Registered');
    return new OllamaProviderAdapter({ baseUrl });
}
exports.init = init;
//# sourceMappingURL=index.js.map