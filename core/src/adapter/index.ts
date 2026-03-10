// Adapter Module
// 统一导出 Provider Adapter 相关类、工具和类型

// Base Adapter
export {
  BaseProviderAdapter,
  OpenAIStreamParser,
  ToolCallAccumulator,
  type StreamParseResult,
} from '../domain/adapter'

// Provider Types
export type {
  Content,
  TokenUsage,
  ProviderConfig,
  ModelCapabilities,
  Tool,
  ToolCall,
} from '../domain/types'

// Provider Service Interfaces
export type {
  IProviderService,
  CompletionOptions,
  CompletionResult,
  StreamCallbacks,
} from '../domain/provider'
