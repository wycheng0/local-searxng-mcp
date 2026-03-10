import { BaseProviderAdapter } from 'zeta-core'
import type {
  Content,
  TokenUsage,
  ProviderConfig,
  ModelCapabilities,
  CompletionOptions,
  CompletionResult,
  StreamCallbacks,
  ToolCall,
} from 'zeta-core'

/**
 * Custom Provider Plugin
 *
 * 这是一个用于测试自动发现机制的自定义 Provider。
 * 支持 custom-model-* 格式的模型名称。
 */

// 实现 IProviderService 接口
class CustomProviderAdapter extends BaseProviderAdapter {
  readonly name = 'custom-provider'
  readonly config: ProviderConfig

  constructor(config: ProviderConfig) {
    super()
    this.config = config
  }

  async streamComplete(
    messages: Array<{ role: string; content: Content }>,
    model: string,
    callbacks: StreamCallbacks,
    options?: CompletionOptions,
  ): Promise<CompletionResult> {
    const lastMessage = messages[messages.length - 1]
    const userContent = typeof lastMessage?.content === 'string' ? lastMessage.content : ''

    // 模拟流式输出
    const responseText = `[Mock] Hello! You said: "${userContent}"`

    for (const char of responseText) {
      callbacks.onContent?.(char)
      // 模拟延迟
      await new Promise((resolve) => setTimeout(resolve, 10))
    }

    const usage: TokenUsage = {
      prompt: this.estimateTokens(messages.map((m) => m.content).join('')),
      completion: this.estimateTokens(responseText),
      total: 0,
    }

    callbacks.onComplete?.(usage)

    return {
      content: responseText,
      usage,
      finishReason: 'stop',
    }
  }

  async complete(
    messages: Array<{ role: string; content: Content }>,
    model: string,
    options?: CompletionOptions,
  ): Promise<CompletionResult> {
    const lastMessage = messages[messages.length - 1]
    const userContent = typeof lastMessage?.content === 'string' ? lastMessage.content : ''

    const responseText = `[Mock] Hello! You said: "${userContent}"`

    const usage: TokenUsage = {
      prompt: this.estimateTokens(messages.map((m) => m.content).join('')),
      completion: this.estimateTokens(responseText),
      total: 0,
    }

    return {
      content: responseText,
      usage,
      finishReason: 'stop',
    }
  }

  supportsModel(model: string): boolean {
    return model.startsWith('custom-model-')
  }

  getModelCapabilities(model: string): ModelCapabilities {
    return {
      supportsStreaming: true,
      supportsVision: false,
      supportsFunctionCalling: false,
      maxTokens: 4096,
    }
  }

  getConfig(): ProviderConfig {
    return this.config
  }
}

/**
 * 初始化 Custom Provider 插件
 *
 * @param container - 应用容器（包含配置）
 */
export async function init(container: { config?: { plugins?: { custom?: { apiKey?: string; baseUrl?: string } } } }): Promise<BaseProviderAdapter> {
  // 从容器中获取配置
  const customConfig = container?.config?.plugins?.custom

  const apiKey = customConfig?.apiKey ?? process.env.CUSTOM_PROVIDER_API_KEY ?? 'mock-api-key'
  const baseUrl = customConfig?.baseUrl ?? process.env.CUSTOM_PROVIDER_BASE_URL ?? 'https://mock.example.com'

  console.log('[custom-provider] Initializing custom provider plugin...')
  console.log('[custom-provider] API Key:', apiKey ? 'set' : 'not set')
  console.log('[custom-provider] Base URL:', baseUrl)

  const adapter = new CustomProviderAdapter({
    apiKey,
    baseUrl,
  })

  console.log('[custom-provider] Custom provider adapter created successfully.')

  return adapter
}
