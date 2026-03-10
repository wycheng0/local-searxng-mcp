/** 消息角色 */
export type Role = 'system' | 'user' | 'assistant' | 'tool';
/** 消息内容 - 字符串或多部分内容 */
export type Content = string | ContentPart[];
/** 内容部分 */
export interface ContentPart {
    type: 'text' | 'image_url' | 'tool_use' | 'tool_result';
    text?: string;
    image_url?: {
        url: string;
    };
    tool_use?: {
        id: string;
        name: string;
        arguments: string;
    };
    tool_result?: {
        tool_use_id: string;
        content: string;
    };
}
/** Token 使用量 - 值对象 */
export interface TokenUsage {
    prompt: number;
    completion: number;
    total: number;
}
/** 模型能力 - 值对象 */
export interface ModelCapabilities {
    vision: boolean;
    tools: boolean;
    streaming: boolean;
    maxTokens: number;
}
/** 提供商配置 - 值对象 */
export interface ProviderConfig {
    name: string;
    baseUrl: string;
    apiKey?: string;
    models: string[];
    capabilities: ModelCapabilities;
}
/** 工具定义 */
export interface Tool {
    type: 'function';
    function: {
        name: string;
        description: string;
        parameters: Record<string, unknown>;
    };
}
/** 工具调用 */
export interface ToolCall {
    id: string;
    type: 'function';
    function: {
        name: string;
        arguments: string;
    };
}
/** 补全状态 */
export type CompletionStatus = 'pending' | 'streaming' | 'completed' | 'failed';
/** 对话配置 */
export interface ConversationConfig {
    provider?: string;
    model?: string;
    contextWindow?: number;
    systemPrompt?: string;
}
//# sourceMappingURL=types.d.ts.map