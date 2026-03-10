import { Conversation } from '../domain';
import type { Content, TokenUsage, IConversationRepository, IProviderService, CompletionOptions, ToolCall } from '../domain';
/**
 * 创建对话选项
 */
export interface CreateConversationOptions {
    provider?: string;
    model?: string;
    systemPrompt?: string;
    contextWindow?: number;
    userId?: string;
}
/**
 * 发送消息选项
 */
export interface SendMessageOptions {
    conversationId: string;
    content: Content;
    completionOptions?: CompletionOptions;
}
/**
 * 流式回调
 */
export interface ChatStreamCallbacks {
    onContent?: (delta: string) => void;
    onToolCall?: (toolCall: ToolCall) => void;
    onError?: (error: Error) => void;
    onComplete?: (result: ChatResult) => void;
}
/**
 * 聊天结果
 */
export interface ChatResult {
    conversationId: string;
    messageId: string;
    content: string;
    toolCalls?: ToolCall[];
    usage: TokenUsage;
    finishReason: string;
}
/**
 * 聊天应用服务
 *
 * 编排对话的创建、消息发送、流式响应等用例。
 */
export declare class ChatService {
    private conversationRepo;
    private getProvider;
    constructor(conversationRepo: IConversationRepository, getProvider: (name: string) => IProviderService);
    /**
     * 创建新对话
     */
    createConversation(options?: CreateConversationOptions): Promise<Conversation>;
    /**
     * 获取对话
     */
    getConversation(id: string): Promise<Conversation>;
    /**
     * 发送消息（非流式）
     */
    sendMessage(options: SendMessageOptions): Promise<ChatResult>;
    /**
     * 发送消息（流式）
     */
    sendMessageStream(options: SendMessageOptions, callbacks: ChatStreamCallbacks): Promise<ChatResult>;
    /**
     * 发送消息并返回 AsyncGenerator（便于 HTTP SSE 响应）
     */
    sendMessageGenerator(options: SendMessageOptions, completionOptions?: CompletionOptions): AsyncGenerator<{
        type: 'content' | 'tool_call' | 'done';
        data: unknown;
    }>;
    /**
     * 准备对话：获取对话、添加用户消息、请求补全
     */
    private _prepareConversation;
    /**
     * 获取 Provider 服务
     */
    private _getProvider;
    /**
     * 完成补全并持久化，返回聊天结果
     */
    private _finalizeAndSave;
    /**
     * 持久化并构建聊天结果
     */
    private _persistAndBuildResult;
    /**
     * 构建补全请求参数
     */
    private _buildCompletionRequest;
    /**
     * 处理补全结果
     */
    private _processCompletionResult;
    /**
     * 持久化消息
     */
    private _persistMessage;
    /**
     * 构建聊天结果
     */
    private _buildChatResult;
    /**
     * 删除对话
     */
    deleteConversation(id: string): Promise<void>;
    /**
     * 切换对话的模型
     */
    switchModel(conversationId: string, provider: string, model: string): Promise<void>;
    /**
     * 获取对话历史
     */
    getConversationHistory(id: string): Promise<{
        messages: Array<{
            id: string;
            role: string;
            content: string;
            createdAt: Date;
        }>;
        completions: Array<{
            id: string;
            model: string;
            provider: string;
            status: string;
            createdAt: Date;
        }>;
    }>;
}
//# sourceMappingURL=chat.service.d.ts.map