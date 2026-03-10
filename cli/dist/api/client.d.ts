/**
 * API 客户端 - 封装与 Gateway 的 HTTP 通信
 */
import type { ApiClientOptions, HealthResponse, ProvidersResponse, ModelsResponse, CreateConversationOptions, ConversationResponse, ConversationHistoryResponse, SendMessageOptions, ChatResponse, StreamEvent } from './types';
export declare class ApiClient {
    private baseUrl;
    private timeout;
    constructor(options: ApiClientOptions);
    /**
     * 发送 HTTP 请求
     */
    private request;
    health(): Promise<HealthResponse>;
    getProviders(): Promise<ProvidersResponse>;
    getModels(): Promise<ModelsResponse>;
    createConversation(options?: CreateConversationOptions): Promise<ConversationResponse>;
    getConversation(id: string): Promise<ConversationHistoryResponse>;
    deleteConversation(id: string): Promise<void>;
    switchModel(conversationId: string, provider: string, model: string): Promise<void>;
    sendMessage(conversationId: string, message: string, options?: SendMessageOptions): Promise<ChatResponse>;
    /**
     * 流式聊天 - 返回 AsyncIterable
     */
    streamMessage(conversationId: string, message: string, options?: SendMessageOptions): AsyncIterable<StreamEvent>;
}
