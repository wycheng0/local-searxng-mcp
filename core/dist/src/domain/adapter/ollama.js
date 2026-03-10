"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OllamaAdapter = void 0;
const adapter_1 = require("../adapter");
/**
 * Ollama 提供商适配器
 *
 * 本地部署的模型服务，API 格式与 OpenAI 不同
 */
class OllamaAdapter extends adapter_1.BaseProviderAdapter {
    name = 'ollama';
    config;
    baseUrl;
    _models = [];
    constructor(options) {
        super();
        this.baseUrl = options.baseUrl ?? 'http://localhost:11434';
        this.config = {
            name: 'ollama',
            baseUrl: this.baseUrl,
            models: [], // 动态获取
            capabilities: {
                vision: true,
                tools: true,
                streaming: true,
                maxTokens: 128000,
            },
        };
    }
    /**
     * 获取可用模型列表
     */
    async fetchModels() {
        try {
            const response = await fetch(`${this.baseUrl}/api/tags`);
            if (!response.ok) {
                throw new Error(`Failed to fetch models: ${response.status}`);
            }
            const data = await response.json();
            this._models = data.models?.map((m) => m.name) ?? [];
            return this._models;
        }
        catch {
            return [];
        }
    }
    supportsModel(model) {
        // Ollama 模型名格式：name 或 name:tag
        return model.length > 0;
    }
    getConfig() {
        return this.config;
    }
    getModelCapabilities(model) {
        // 视觉支持取决于模型
        const visionModels = ['llava', 'bakllava', 'moondream', 'llama3.2-vision'];
        const supportsVision = visionModels.some((vm) => model.includes(vm));
        return {
            vision: supportsVision,
            tools: true,
            streaming: true,
            maxTokens: 128000,
        };
    }
    async streamComplete(messages, model, callbacks, options) {
        const response = await this.makeRequest(`${this.baseUrl}/api/chat`, this.buildRequestBody(messages, model, options, true));
        const reader = response.body.getReader();
        const toolCallAcc = new adapter_1.ToolCallAccumulator();
        let content = '';
        let finishReason = 'stop';
        let usage;
        let toolCallIndex = 0;
        try {
            while (true) {
                const { done, value } = await reader.read();
                if (done)
                    break;
                const chunk = this.decode(value);
                // Ollama 使用 NDJSON 格式，每行是一个完整 JSON
                for (const line of this.parseNDJsonLines(chunk)) {
                    try {
                        const parsed = JSON.parse(line);
                        // 处理消息内容
                        if (parsed.message?.content) {
                            content += parsed.message.content;
                            callbacks.onContent?.(parsed.message.content);
                        }
                        // 处理工具调用
                        if (parsed.message?.tool_calls) {
                            for (const tc of parsed.message.tool_calls) {
                                const toolCall = {
                                    id: tc.id ?? `tc-${toolCallIndex}`,
                                    type: 'function',
                                    function: {
                                        name: tc.function?.name ?? '',
                                        arguments: typeof tc.function?.arguments === 'string'
                                            ? tc.function.arguments
                                            : JSON.stringify(tc.function?.arguments ?? {}),
                                    },
                                };
                                toolCallAcc.append({
                                    index: toolCallIndex++,
                                    id: toolCall.id,
                                    name: toolCall.function.name,
                                    arguments: toolCall.function.arguments,
                                });
                                callbacks.onToolCall?.(toolCall);
                            }
                            finishReason = 'tool_calls';
                        }
                        // 完成 - 当 Ollama 发送 done: true 时立即调用 onComplete
                        if (parsed.done) {
                            usage = {
                                prompt: parsed.prompt_eval_count ?? 0,
                                completion: parsed.eval_count ?? 0,
                                total: (parsed.prompt_eval_count ?? 0) + (parsed.eval_count ?? 0),
                            };
                            // 立即调用 onComplete，因为这是流的结束
                            callbacks.onComplete?.(usage);
                        }
                    }
                    catch {
                        // 忽略解析错误
                    }
                }
            }
        }
        catch (error) {
            callbacks.onError?.(error);
            throw error;
        }
        // 估算 usage（仅在未设置时）
        if (!usage) {
            usage = {
                prompt: this.estimatePromptTokens(messages),
                completion: this.estimateTokens(content),
                total: 0,
            };
            usage.total = usage.prompt + usage.completion;
        }
        const toolCalls = toolCallAcc.getToolCalls();
        return {
            content,
            toolCalls: toolCalls.length > 0 ? toolCalls : undefined,
            usage,
            finishReason: finishReason,
        };
    }
    async complete(messages, model, options) {
        const response = await this.makeRequest(`${this.baseUrl}/api/chat`, this.buildRequestBody(messages, model, options, false));
        const data = await response.json();
        const message = data.message;
        const toolCalls = message?.tool_calls?.map((tc, index) => ({
            id: tc.id ?? `tc-${index}`,
            type: 'function',
            function: {
                name: tc.function?.name ?? '',
                arguments: typeof tc.function?.arguments === 'string'
                    ? tc.function.arguments
                    : JSON.stringify(tc.function?.arguments ?? {}),
            },
        }));
        const usage = {
            prompt: data.prompt_eval_count ?? this.estimatePromptTokens(messages),
            completion: data.eval_count ?? this.estimateTokens(message?.content ?? ''),
            total: (data.prompt_eval_count ?? 0) + (data.eval_count ?? 0),
        };
        return {
            content: message?.content ?? '',
            toolCalls,
            usage,
            finishReason: toolCalls && toolCalls.length > 0 ? 'tool_calls' : 'stop',
        };
    }
    // ============ 受保护方法 ============
    /**
     * 构建 Ollama 请求体
     *
     * Ollama 使用不同的 API 格式，需要特殊处理
     */
    buildRequestBody(messages, model, options, stream) {
        // 转换消息格式为 Ollama 格式
        const ollamaMessages = messages.map((m) => {
            // 处理多部分内容
            let content;
            const images = [];
            if (typeof m.content === 'string') {
                content = m.content;
            }
            else {
                const textParts = [];
                for (const part of m.content) {
                    if (part.type === 'text' && part.text) {
                        textParts.push(part.text);
                    }
                    else if (part.type === 'image_url' && part.image_url?.url) {
                        // 提取 base64 数据
                        const url = part.image_url.url;
                        if (url.startsWith('data:')) {
                            images.push(url.split(',')[1]);
                        }
                        else {
                            images.push(url);
                        }
                    }
                }
                content = textParts.join('\n');
            }
            const msg = { role: m.role, content };
            if (images.length > 0) {
                msg.images = images;
            }
            return msg;
        });
        const body = {
            model,
            messages: ollamaMessages,
            stream,
        };
        // Ollama 的 options 格式
        const ollamaOptions = {};
        if (options?.temperature !== undefined) {
            ollamaOptions.temperature = options.temperature;
        }
        if (options?.maxTokens !== undefined) {
            ollamaOptions.num_predict = options.maxTokens;
        }
        if (options?.topP !== undefined) {
            ollamaOptions.top_p = options.topP;
        }
        if (options?.stopSequences) {
            ollamaOptions.stop = options.stopSequences;
        }
        if (Object.keys(ollamaOptions).length > 0) {
            body.options = ollamaOptions;
        }
        // 工具
        if (options?.tools) {
            body.tools = options.tools.map((t) => ({
                type: 'function',
                function: {
                    name: t.function.name,
                    description: t.function.description,
                    parameters: t.function.parameters,
                },
            }));
        }
        return body;
    }
}
exports.OllamaAdapter = OllamaAdapter;
//# sourceMappingURL=ollama.js.map