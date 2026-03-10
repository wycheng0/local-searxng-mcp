// Domain Layer Exports

// Aggregate Root
export { AggregateRoot } from './aggregate-root'

// Types & Value Objects
export type {
  Role,
  Content,
  ContentPart,
  TokenUsage,
  ModelCapabilities,
  ProviderConfig,
  Tool,
  ToolCall,
  CompletionStatus,
  ConversationConfig,
} from './types'

// Entities
export { Message } from './message'
export { Completion } from './completion'

// Aggregate Root
export { Conversation } from './conversation'

// Domain Service Interfaces (Ports)
export type {
  CompletionResult,
  StreamCallbacks,
  IProviderService,
  CompletionOptions,
  IProviderFactory,
} from './provider'

// Provider Meta Interface
export type {
  IProviderMeta,
} from './provider-meta'

// Completion Service Interface
export type {
  ICompletionService,
} from './completion-service'

// Provider Adapter
export {
  BaseProviderAdapter,
  OpenAIStreamParser,
  ToolCallAccumulator,
  type StreamParseResult,
  OpenAIAdapter,
  DeepSeekAdapter,
  OllamaAdapter,
} from './adapter'

// Repository Interfaces (Ports)
export type {
  ConversationQueryOptions,
  IConversationRepository,
  IUnitOfWork,
  IDomainEvent,
  IEventStore,
} from './repository'
