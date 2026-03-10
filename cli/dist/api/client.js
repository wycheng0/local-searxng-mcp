/**
 * API 客户端 - 封装与 Gateway 的 HTTP 通信
 */
import { SSEParser } from './sse';
export class ApiClient {
    baseUrl;
    timeout;
    constructor(options) {
        this.baseUrl = options.baseUrl.replace(/\/$/, '');
        this.timeout = options.timeout ?? 30000;
    }
    /**
     * 发送 HTTP 请求
     */
    async request(path, options = {}) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.timeout);
        try {
            const response = await fetch(`${this.baseUrl}${path}`, {
                ...options,
                headers: {
                    'Content-Type': 'application/json',
                    ...options.headers,
                },
                signal: controller.signal,
            });
            if (!response.ok) {
                const error = await response.text();
                throw new Error(`HTTP ${response.status}: ${error}`);
            }
            return response.json();
        }
        finally {
            clearTimeout(timeoutId);
        }
    }
    // ============ 健康检查 ============
    async health() {
        return this.request('/api/v1/health');
    }
    // ============ 提供商 & 模型 ============
    async getProviders() {
        return this.request('/api/v1/providers');
    }
    async getModels() {
        return this.request('/api/v1/providers/models');
    }
    // ============ 对话管理 ============
    async createConversation(options) {
        return this.request('/api/v1/conversations', {
            method: 'POST',
            body: JSON.stringify(options ?? {}),
        });
    }
    async getConversation(id) {
        return this.request(`/api/v1/conversations/${id}`);
    }
    async deleteConversation(id) {
        await this.request(`/api/v1/conversations/${id}`, {
            method: 'DELETE',
        });
    }
    async switchModel(conversationId, provider, model) {
        await this.request(`/api/v1/conversations/${conversationId}/model`, {
            method: 'PUT',
            body: JSON.stringify({ provider, model }),
        });
    }
    // ============ 聊天 ============
    async sendMessage(conversationId, message, options) {
        return this.request('/api/v1/chat', {
            method: 'POST',
            body: JSON.stringify({
                conversationId,
                message,
                ...options,
            }),
        });
    }
    /**
     * 流式聊天 - 返回 AsyncIterable
     */
    async *streamMessage(conversationId, message, options) {
        const response = await fetch(`${this.baseUrl}/api/v1/chat/stream`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                conversationId,
                message,
                ...options,
            }),
        });
        if (!response.ok) {
            const error = await response.text();
            throw new Error(`HTTP ${response.status}: ${error}`);
        }
        const reader = response.body?.getReader();
        if (!reader) {
            throw new Error('Response body is null');
        }
        const decoder = new TextDecoder();
        const parser = new SSEParser();
        try {
            while (true) {
                const { done, value } = await reader.read();
                if (done) {
                    // Flush any remaining data in the parser buffer before exiting
                    const remainingBuffer = parser['buffer'];
                    if (remainingBuffer && remainingBuffer.trim()) {
                        const trimmed = remainingBuffer.trim();
                        if (trimmed.startsWith('data:')) {
                            try {
                                const dataStr = trimmed.slice(5).trim();
                                yield JSON.parse(dataStr);
                            }
                            catch {
                                // Ignore parse errors
                            }
                        }
                    }
                    break;
                }
                const chunk = decoder.decode(value);
                for (const { data } of parser.parse(chunk)) {
                    try {
                        yield JSON.parse(data);
                    }
                    catch {
                        // 忽略解析错误
                    }
                }
            }
        }
        finally {
            reader.releaseLock();
        }
    }
}
