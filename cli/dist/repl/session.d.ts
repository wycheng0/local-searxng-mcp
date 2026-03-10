/**
 * REPL 会话管理
 */
import type { ApiClient } from '../api';
import type { CliConfig } from '../config';
import type { SessionState } from '../types';
/**
 * REPL 会话
 */
export declare class REPLSession {
    private state;
    private api;
    private config;
    constructor(api: ApiClient, config: CliConfig);
    /**
     * 初始化会话 - 获取或创建对话
     */
    init(options?: {
        conversationId?: string;
        model?: string;
    }): Promise<void>;
    /**
     * 创建新对话
     */
    createNewConversation(model?: string): Promise<string>;
    /**
     * 发送消息（流式）
     */
    sendMessage(content: string, options?: {
        temperature?: number;
        maxTokens?: number;
    }): AsyncGenerator<{
        type: string;
        data: unknown;
    }>;
    /**
     * 切换模型
     */
    switchModel(provider: string, model: string): Promise<void>;
    /**
     * 获取当前状态
     */
    getState(): SessionState;
    /**
     * 获取对话 ID
     */
    getConversationId(): string | null;
    /**
     * 设置对话 ID（用于切换对话）
     */
    setConversationId(id: string): Promise<void>;
    /**
     * 清空当前对话（创建新对话）
     */
    clear(): Promise<void>;
}
