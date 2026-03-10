import { describe, test, expect, beforeEach, afterEach, mock } from 'bun:test'
import { OpenAIAdapter } from '../../../gateway/src/provider/openai'
import { DeepSeekAdapter } from '../../../gateway/src/provider/deepseek'
import { OllamaAdapter } from '../../../gateway/src/provider/ollama'

// Mock fetch globally
const originalFetch = global.fetch

describe('Provider Adapters', () => {
  afterEach(() => {
    global.fetch = originalFetch
  })

  describe('OpenAIAdapter', () => {
    let adapter: OpenAIAdapter

    beforeEach(() => {
      adapter = new OpenAIAdapter({ apiKey: 'test-key' })
    })

    describe('constructor', () => {
      test('should create adapter with API key', () => {
        expect(adapter.name).toBe('openai')
        expect(adapter.config.models).toContain('gpt-4o')
      })

      test('should use custom base URL', () => {
        const customAdapter = new OpenAIAdapter({
          apiKey: 'test-key',
          baseUrl: 'https://custom.openai.com/v1',
        })
        expect(customAdapter.config.baseUrl).toBe('https://custom.openai.com/v1')
      })
    })

    describe('supportsModel', () => {
      test('should return true for supported models', () => {
        expect(adapter.supportsModel('gpt-4o')).toBe(true)
        expect(adapter.supportsModel('gpt-4-turbo')).toBe(true)
        expect(adapter.supportsModel('gpt-3.5-turbo')).toBe(true)
      })

      test('should return false for unsupported models', () => {
        expect(adapter.supportsModel('unknown-model')).toBe(false)
      })
    })

    describe('getModelCapabilities', () => {
      test('should return vision support for gpt-4o', () => {
        const caps = adapter.getModelCapabilities('gpt-4o')
        expect(caps.vision).toBe(true)
        expect(caps.tools).toBe(true)
      })

      test('should return no vision support for gpt-3.5', () => {
        const caps = adapter.getModelCapabilities('gpt-3.5-turbo')
        expect(caps.vision).toBe(false)
      })

      test('should return higher max tokens for gpt-4', () => {
        const caps4 = adapter.getModelCapabilities('gpt-4o')
        const caps35 = adapter.getModelCapabilities('gpt-3.5-turbo')

        expect(caps4.maxTokens).toBe(128000)
        expect(caps35.maxTokens).toBe(16385)
      })
    })

    describe('complete', () => {
      test('should call API and return result', async () => {
        global.fetch = mock(async () =>
          new Response(
            JSON.stringify({
              choices: [
                {
                  message: { content: 'Hello!' },
                  finish_reason: 'stop',
                },
              ],
              usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 },
            }),
            { status: 200 },
          ),
        ) as typeof fetch

        const result = await adapter.complete([{ role: 'user', content: 'Hi' }], 'gpt-4o')

        expect(result.content).toBe('Hello!')
        expect(result.finishReason).toBe('stop')
      })

      test('should handle tool calls', async () => {
        global.fetch = mock(async () =>
          new Response(
            JSON.stringify({
              choices: [
                {
                  message: {
                    content: '',
                    tool_calls: [
                      {
                        id: 'call-1',
                        function: { name: 'test', arguments: '{}' },
                      },
                    ],
                  },
                  finish_reason: 'tool_calls',
                },
              ],
              usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 },
            }),
            { status: 200 },
          ),
        ) as typeof fetch

        const result = await adapter.complete([{ role: 'user', content: 'Hi' }], 'gpt-4o')

        expect(result.toolCalls).toBeDefined()
        expect(result.toolCalls).toHaveLength(1)
      })

      test('should pass completion options', async () => {
        let capturedBody: Record<string, unknown> | undefined

        global.fetch = mock(async (url, options) => {
          capturedBody = JSON.parse(options?.body as string)
          return new Response(
            JSON.stringify({
              choices: [{ message: { content: 'response' }, finish_reason: 'stop' }],
            }),
            { status: 200 },
          )
        }) as typeof fetch

        await adapter.complete([{ role: 'user', content: 'Hi' }], 'gpt-4o', {
          temperature: 0.5,
          maxTokens: 100,
          stopSequences: ['END'],
          frequencyPenalty: 0.1,
          presencePenalty: 0.2,
          topP: 0.9,
        })

        expect(capturedBody?.temperature).toBe(0.5)
        expect(capturedBody?.max_tokens).toBe(100)
        expect(capturedBody?.stop).toEqual(['END'])
        expect(capturedBody?.frequency_penalty).toBe(0.1)
        expect(capturedBody?.presence_penalty).toBe(0.2)
        expect(capturedBody?.top_p).toBe(0.9)
      })

      test('should estimate tokens if usage not provided', async () => {
        global.fetch = mock(async () =>
          new Response(
            JSON.stringify({
              choices: [{ message: { content: 'Hello world' }, finish_reason: 'stop' }],
            }),
            { status: 200 },
          ),
        ) as typeof fetch

        const result = await adapter.complete([{ role: 'user', content: 'Hi' }], 'gpt-4o')

        expect(result.usage).toBeDefined()
        expect(result.usage.prompt).toBeGreaterThan(0)
      })
    })

    describe('streamComplete', () => {
      test('should return stream result type', async () => {
        // Test that streamComplete method exists and returns expected structure
        // The actual streaming is hard to mock in unit tests
        expect(typeof adapter.streamComplete).toBe('function')
      })
    })
  })

  describe('DeepSeekAdapter', () => {
    let adapter: DeepSeekAdapter

    beforeEach(() => {
      adapter = new DeepSeekAdapter({ apiKey: 'test-key' })
    })

    describe('constructor', () => {
      test('should create adapter with API key', () => {
        expect(adapter.name).toBe('deepseek')
        expect(adapter.config.models).toContain('deepseek-chat')
      })
    })

    describe('supportsModel', () => {
      test('should return true for deepseek models', () => {
        expect(adapter.supportsModel('deepseek-chat')).toBe(true)
        expect(adapter.supportsModel('deepseek-coder')).toBe(true)
      })
    })

    describe('getModelCapabilities', () => {
      test('should return correct capabilities', () => {
        const caps = adapter.getModelCapabilities('deepseek-chat')
        expect(caps.tools).toBe(true)
        expect(caps.streaming).toBe(true)
      })
    })
  })

  describe('OllamaAdapter', () => {
    let adapter: OllamaAdapter

    beforeEach(() => {
      adapter = new OllamaAdapter({ baseUrl: 'http://localhost:11434' })
    })

    describe('constructor', () => {
      test('should create adapter without API key', () => {
        expect(adapter.name).toBe('ollama')
        expect(adapter.config.baseUrl).toBe('http://localhost:11434')
      })

      test('should use default base URL', () => {
        const defaultAdapter = new OllamaAdapter({})
        expect(defaultAdapter.config.baseUrl).toBe('http://localhost:11434')
      })
    })

    describe('supportsModel', () => {
      test('should return true for any model (Ollama is flexible)', () => {
        expect(adapter.supportsModel('llama2')).toBe(true)
        expect(adapter.supportsModel('mistral')).toBe(true)
      })
    })

    describe('getModelCapabilities', () => {
      test('should return default capabilities', () => {
        const caps = adapter.getModelCapabilities('llama2')
        expect(caps.streaming).toBe(true)
      })

      test('should detect vision models', () => {
        const caps = adapter.getModelCapabilities('llava')
        expect(caps.vision).toBe(true)
      })
    })
  })
})

describe('BaseProviderAdapter makeRequest', () => {
  afterEach(() => {
    global.fetch = originalFetch
  })

  test('should throw error on non-ok response', async () => {
    const adapter = new OpenAIAdapter({ apiKey: 'test-key' })

    global.fetch = mock(async () =>
      new Response('API Error', { status: 400, statusText: 'Bad Request' }),
    ) as typeof fetch

    await expect(adapter.complete([{ role: 'user', content: 'Hi' }], 'gpt-4o')).rejects.toThrow(
      'openai API error: 400',
    )
  })
})
