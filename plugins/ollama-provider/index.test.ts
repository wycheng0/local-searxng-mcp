import { describe, it, expect, beforeEach, afterEach } from 'bun:test'
import { OllamaAdapter } from '../../gateway/src/provider/ollama'
import type { IProviderService } from '../../core/src/domain/provider'

// 模拟 init 函数的逻辑
function createInit() {
  return function init(register: (provider: IProviderService) => void): void {
    const baseUrl = process.env.OLLAMA_BASE_URL

    const provider = new OllamaAdapter({
      baseUrl: baseUrl || 'http://localhost:11434',
    })

    register(provider)
  }
}

describe('ollama-provider plugin', () => {
  let originalEnv: NodeJS.ProcessEnv

  beforeEach(() => {
    originalEnv = { ...process.env }
  })

  afterEach(() => {
    process.env = originalEnv
  })

  it('should register provider without API KEY (local model)', () => {
    delete process.env.OLLAMA_BASE_URL
    delete process.env.OPENAI_API_KEY

    let registeredProvider: IProviderService | null = null

    const init = createInit()
    init((provider) => {
      registeredProvider = provider
    })

    expect(registeredProvider).not.toBeNull()
    expect(registeredProvider?.name).toBe('ollama')
  })

  it('should use default baseUrl http://localhost:11434 when env not set', () => {
    delete process.env.OLLAMA_BASE_URL

    let registeredProvider: IProviderService | null = null

    const init = createInit()
    init((provider) => {
      registeredProvider = provider
    })

    const config = registeredProvider!.getConfig()
    expect(config.baseUrl).toBe('http://localhost:11434')
  })

  it('should use custom baseUrl from OLLAMA_BASE_URL env', () => {
    process.env.OLLAMA_BASE_URL = 'http://192.168.1.100:11434'

    let registeredProvider: IProviderService | null = null

    const init = createInit()
    init((provider) => {
      registeredProvider = provider
    })

    const config = registeredProvider!.getConfig()
    expect(config.baseUrl).toBe('http://192.168.1.100:11434')
  })

  it('should have correct capabilities', () => {
    delete process.env.OLLAMA_BASE_URL

    let registeredProvider: IProviderService | null = null

    const init = createInit()
    init((provider) => {
      registeredProvider = provider
    })

    const capabilities = registeredProvider!.getModelCapabilities('llama3')
    expect(capabilities.vision).toBe(false)
    expect(capabilities.tools).toBe(true)
    expect(capabilities.streaming).toBe(true)
  })

  it('should support vision for vision-capable models', () => {
    delete process.env.OLLAMA_BASE_URL

    let registeredProvider: IProviderService | null = null

    const init = createInit()
    init((provider) => {
      registeredProvider = provider
    })

    const capabilities = registeredProvider!.getModelCapabilities('llava')
    expect(capabilities.vision).toBe(true)
  })
})
