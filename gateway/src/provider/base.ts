import {
  BaseProviderAdapter,
  OpenAIStreamParser,
  ToolCallAccumulator,
  type StreamParseResult,
  type ProviderConfig,
  type ModelCapabilities,
} from 'zeta-core'
import type { TokenUsage, ToolCall } from 'zeta-core'

// Re-export for backward compatibility
export { BaseProviderAdapter, OpenAIStreamParser, ToolCallAccumulator, type StreamParseResult }

// Re-export types for backward compatibility
export type { TokenUsage, ToolCall, ProviderConfig, ModelCapabilities }
