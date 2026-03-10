"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DeepSeekAdapter = void 0;
const adapter_1 = require("../adapter");
/**
 * DeepSeek 提供商适配器
 *
 * API 兼容 OpenAI 格式，支持 deepseek-chat 和 deepseek-reasoner
 */
class DeepSeekAdapter extends adapter_1.BaseProviderAdapter {
    name = 'deepseek';
    config;
    baseUrl;
    apiKey;
    constructor(options) {
        super();
        this.apiKey = options.apiKey;
        this.baseUrl = options.baseUrl ?? 'https://api.deepseek.com/v1';
        this.config = {
            name: 'deepseek',
            baseUrl: this.baseUrl,
            apiKey: this.apiKey,
            models: ['deepseek-chat', 'deepseek-reasoner'],
            capabilities: {
                vision: false,
                tools: true,
                streaming: true,
                maxTokens: 64000,
            },
        };
    }
    supportsModel(model) {
        return this.config.models.includes(model) || model.startsWith('deepseek-');
    }
    getConfig() {
        return this.config;
    }
    getModelCapabilities(model) {
        return {
            vision: false,
            tools: model === 'deepseek-chat', // reasoner 不支持工具
            streaming: true,
            maxTokens: model === 'deepseek-reasoner' ? 64000 : 8192,
        };
    }
    /**
     * 构建 DeepSeek 请求体
     *
     * 重写基类方法，处理 DeepSeek 特有的选项（如仅 deepseek-chat 支持工具）
     */
    buildRequestBody(messages, model, options, stream = false) {
        const body = super.buildRequestBody(messages, model, options, stream);
        // DeepSeek 仅 deepseek-chat 支持工具
        if (options?.tools && model === 'deepseek-chat') {
            body.tools = options.tools;
        }
        else {
            delete body.tools;
        }
        return body;
    }
    async streamComplete(messages, model, callbacks, options) {
        const response = await this.makeRequest(`${this.baseUrl}/chat/completions`, this.buildRequestBody(messages, model, options, true), { Authorization: `Bearer ${this.apiKey}` });
        const reader = response.body.getReader();
        const toolCallAcc = new adapter_1.ToolCallAccumulator();
        let content = '';
        let reasoningContent = ''; // DeepSeek reasoner 特有
        let finishReason = 'stop';
        let usage;
        try {
            while (true) {
                const { done, value } = await reader.read();
                if (done)
                    break;
                const chunk = this.decode(value);
                // 先尝试 DeepSeek 特有格式解析
                for (const line of this.parseSSELines(chunk)) {
                    try {
                        const parsed = JSON.parse(line);
                        const choice = parsed.choices?.[0];
                        if (choice) {
                            // 普通 content
                            if (choice.delta?.content) {
                                content += choice.delta.content;
                                callbacks.onContent?.(choice.delta.content);
                            }
                            // DeepSeek reasoner 的 reasoning_content
                            if (choice.delta?.reasoning_content) {
                                reasoningContent += choice.delta.reasoning_content;
                            }
                            // 工具调用
                            if (choice.delta?.tool_calls) {
                                for (const tc of choice.delta.tool_calls) {
                                    toolCallAcc.append({
                                        index: tc.index,
                                        id: tc.id,
                                        name: tc.function?.name,
                                        arguments: tc.function?.arguments,
                                    });
                                }
                            }
                            if (choice.finish_reason) {
                                finishReason = choice.finish_reason;
                            }
                            if (parsed.usage) {
                                usage = {
                                    prompt: parsed.usage.prompt_tokens,
                                    completion: parsed.usage.completion_tokens,
                                    total: parsed.usage.total_tokens,
                                };
                            }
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
        const toolCalls = toolCallAcc.getToolCalls();
        if (toolCalls.length > 0) {
            finishReason = 'tool_calls';
            toolCalls.forEach((tc) => callbacks.onToolCall?.(tc));
        }
        // 估算 usage
        if (!usage) {
            usage = {
                prompt: this.estimatePromptTokens(messages),
                completion: this.estimateTokens(content + reasoningContent),
                total: 0,
            };
            usage.total = usage.prompt + usage.completion;
        }
        callbacks.onComplete?.(usage);
        // 如果有 reasoning_content，可以附加到 content 或作为元数据返回
        const finalContent = reasoningContent
            ? `[Reasoning]\n${reasoningContent}\n\n[Response]\n${content}`
            : content;
        return {
            content: finalContent,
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
        // 处理 reasoning_content
        let content = choice.message?.content ?? '';
        if (choice.message?.reasoning_content) {
            content = `[Reasoning]\n${choice.message.reasoning_content}\n\n[Response]\n${content}`;
        }
        return {
            content,
            toolCalls,
            usage: data.usage ?? {
                prompt: this.estimatePromptTokens(messages),
                completion: this.estimateTokens(content),
                total: 0,
            },
            finishReason: choice.finish_reason ?? 'stop',
        };
    }
}
exports.DeepSeekAdapter = DeepSeekAdapter;
//# sourceMappingURL=deepseek.js.map