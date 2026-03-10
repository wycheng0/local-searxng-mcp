/**
 * API 响应类型定义
 */

// ============ 健康检查 ============

export interface HealthResponse {
  status: string
  timestamp: string
}

// ============ 提供商 & 模型 ============

export interface ProviderInfo {
  name: string
  models: string[]
  isAvailable: boolean
}

export interface ProvidersResponse {
  providers: ProviderInfo[]
}

export interface ModelsResponse {
  models: string[]
}

// ============ 对话 ============

export interface CreateConversationOptions {
  provider?: string
  model?: string
  systemPrompt?: string
}

export interface ConversationResponse {
  id: string
  provider: string
  model: string
  createdAt: string
}

export interface MessageItem {
  id: string
  role: 'system' | 'user' | 'assistant' | 'tool'
  content: string
  createdAt: Date
}

export interface CompletionInfo {
  id: string
  model: string
  provider: string
  status: string
  createdAt: Date
}

export interface ConversationHistoryResponse {
  messages: MessageItem[]
  completions: CompletionInfo[]
}

// ============ 聊天 ============

export interface SendMessageOptions {
  temperature?: number
  maxTokens?: number
}

export interface ChatResponse {
  conversationId: string
  messageId: string
  content: string
  toolCalls?: unknown[]
  usage: {
    prompt: number
    completion: number
    total: number
  }
  finishReason: string
}

// ============ 流式事件 ============

export type StreamEventType = 'content' | 'tool_call' | 'done' | 'error'

export interface ContentStreamData {
  delta: string
}

export interface ToolCallStreamData {
  id: string
  name: string
  arguments: string
}

export interface DoneStreamData {
  messageId: string
  usage: {
    prompt: number
    completion: number
    total: number
  }
  finishReason: string
}

export interface ErrorStreamData {
  message: string
}

export interface StreamEvent {
  type: StreamEventType
  data: ContentStreamData | ToolCallStreamData | DoneStreamData | ErrorStreamData
}

// ============ API 客户端配置 ============

export interface ApiClientOptions {
  baseUrl: string
  timeout?: number
}
