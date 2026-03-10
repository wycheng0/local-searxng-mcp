import { describe, test, expect, beforeEach, afterEach } from 'bun:test'
import { ProviderFactory, initProvidersFromEnv } from '../../../gateway/src/provider/factory'
import {
  OpenAIStreamParser,
  ToolCallAccumulator,
  BaseProviderAdapter,
} from '../../../gateway/src/provider/base'
import type { StreamParseResult } from '../../../gateway/src/provider/base'

// Concrete implementation for testing BaseProviderAdapter
class TestProviderAdapter extends BaseProviderAdapter {
  readonly name = 'test'
  readonly config = {
    name: 'test',
    baseUrl: 'https://api.test.com',
    models: ['test-model'],
    capabilities: { vision: false, tools: false, streaming: true, maxTokens: 4000 },
  }

  streamComplete = async () => ({
    content: 'response',
    usage: { prompt: 10, completion: 5, total: 15 },
    finishReason: 'stop',
  })

  complete = async () => ({
    content: 'response',
    usage: { prompt: 10, completion: 5, total: 15 },
    finishReason: 'stop',
  })

  supportsModel = (model: string) => model === 'test-model'

  getModelCapabilities = () => ({
    vision: false,
    tools: false,
    streaming: true,
    maxTokens: 4000,
  })
}

describe('ProviderFactory', () => {
  let factory: ProviderFactory

  beforeEach(() => {
    factory = new ProviderFactory()
  })

  describe('registerConfig', () => {
    test('should register provider config', () => {
      factory.registerConfig('test', { apiKey: 'test-key' })
      // Config is stored internally, verified by create
    })
  })

  describe('create', () => {
    test('should create OpenAI provider', () => {
      const provider = factory.create('openai', { apiKey: 'test-key' })
      expect(provider.name).toBe('openai')
    })

    test('should create DeepSeek provider', () => {
      const provider = factory.create('deepseek', { apiKey: 'test-key' })
      expect(provider.name).toBe('deepseek')
    })

    test('should create Ollama provider without API key', () => {
      const provider = factory.create('ollama')
      expect(provider.name).toBe('ollama')
    })

    test('should throw for OpenAI without API key', () => {
      expect(() => factory.create('openai')).toThrow('OpenAI API key is required')
    })

    test('should throw for DeepSeek without API key', () => {
      expect(() => factory.create('deepseek')).toThrow('DeepSeek API key is required')
    })

    test('should throw for unknown provider', () => {
      expect(() => factory.create('unknown')).toThrow('Unknown provider: unknown')
    })

    test('should return cached provider', () => {
      const provider1 = factory.create('ollama')
      const provider2 = factory.create('ollama')
      expect(provider1).toBe(provider2)
    })

    test('should merge configs', () => {
      factory.registerConfig('ollama', { baseUrl: 'http://default:11434' })
      const provider = factory.create('ollama', { baseUrl: 'http://custom:11434' })
      expect(provider).toBeDefined()
    })
  })

  describe('getAvailableProviders', () => {
    test('should return list of available providers', () => {
      const providers = factory.getAvailableProviders()
      expect(providers).toContain('openai')
      expect(providers).toContain('deepseek')
      expect(providers).toContain('ollama')
    })
  })

  describe('get', () => {
    test('should return undefined for non-created provider', () => {
      expect(factory.get('openai')).toBeUndefined()
    })

    test('should return created provider', () => {
      factory.create('ollama')
      expect(factory.get('ollama')).toBeDefined()
    })
  })

  describe('has', () => {
    test('should return false for non-created provider', () => {
      expect(factory.has('openai')).toBe(false)
    })

    test('should return true for created provider', () => {
      factory.create('ollama')
      expect(factory.has('ollama')).toBe(true)
    })
  })

  describe('clear', () => {
    test('should clear cached providers', () => {
      factory.create('ollama')
      factory.clear()
      expect(factory.has('ollama')).toBe(false)
    })
  })
})

describe('initProvidersFromEnv', () => {
  const originalEnv = { ...process.env }

  afterEach(() => {
    // Restore original env
    for (const key of Object.keys(process.env)) {
      if (!(key in originalEnv)) {
        delete process.env[key]
      } else {
        process.env[key] = originalEnv[key]
      }
    }
  })

  test('should register OpenAI config from env', () => {
    process.env.OPENAI_API_KEY = 'test-openai-key'
    process.env.OPENAI_BASE_URL = 'https://custom.openai.com'

    initProvidersFromEnv()
    // Verified by being able to create provider
  })

  test('should register DeepSeek config from env', () => {
    process.env.DEEPSEEK_API_KEY = 'test-deepseek-key'
    process.env.DEEPSEEK_BASE_URL = 'https://custom.deepseek.com'

    initProvidersFromEnv()
  })

  test('should register Ollama config from env', () => {
    process.env.OLLAMA_BASE_URL = 'http://custom.ollama:11434'

    initProvidersFromEnv()
  })
})

describe('OpenAIStreamParser', () => {
  let parser: OpenAIStreamParser

  beforeEach(() => {
    parser = new OpenAIStreamParser()
  })

  describe('parse', () => {
    test('should parse SSE data lines', () => {
      const chunk = 'data: {"choices":[{"delta":{"content":"Hello"}}]}\n\n'
      const results: StreamParseResult[] = []

      for (const result of parser.parse(chunk)) {
        results.push(result)
      }

      expect(results).toHaveLength(1)
      expect(results[0].delta).toBe('Hello')
    })

    test('should parse multiple lines', () => {
      const chunk =
        'data: {"choices":[{"delta":{"content":"Hello"}}]}\ndata: {"choices":[{"delta":{"content":" world"}}]}\n\n'
      const results: StreamParseResult[] = []

      for (const result of parser.parse(chunk)) {
        results.push(result)
      }

      expect(results).toHaveLength(2)
    })

    test('should skip [DONE] marker', () => {
      const chunk = 'data: [DONE]\n\n'
      const results: StreamParseResult[] = []

      for (const result of parser.parse(chunk)) {
        results.push(result)
      }

      expect(results).toHaveLength(0)
    })

    test('should skip empty data lines', () => {
      const chunk = 'data: \n\n'
      const results: StreamParseResult[] = []

      for (const result of parser.parse(chunk)) {
        results.push(result)
      }

      expect(results).toHaveLength(0)
    })

    test('should skip lines without data prefix', () => {
      const chunk = ': comment\n\nevent: message\n\n'
      const results: StreamParseResult[] = []

      for (const result of parser.parse(chunk)) {
        results.push(result)
      }

      expect(results).toHaveLength(0)
    })

    test('should handle partial lines (buffer across chunks)', () => {
      // First chunk with incomplete line
      const chunk1 = 'data: {"choices":[{"delta":{"content":"Hel'
      const chunk2 = 'lo"}}]}\n\n'

      const results1: StreamParseResult[] = []
      for (const result of parser.parse(chunk1)) {
        results1.push(result)
      }
      expect(results1).toHaveLength(0)

      const results2: StreamParseResult[] = []
      for (const result of parser.parse(chunk2)) {
        results2.push(result)
      }
      expect(results2).toHaveLength(1)
      expect(results2[0].delta).toBe('Hello')
    })

    test('should parse finish reason', () => {
      const chunk = 'data: {"choices":[{"finish_reason":"stop"}]}\n\n'
      const results: StreamParseResult[] = []

      for (const result of parser.parse(chunk)) {
        results.push(result)
      }

      expect(results).toHaveLength(1)
      expect(results[0].finishReason).toBe('stop')
    })

    test('should parse usage', () => {
      const chunk =
        'data: {"choices":[{"delta":{}}],"usage":{"prompt_tokens":10,"completion_tokens":5,"total_tokens":15}}\n\n'
      const results: StreamParseResult[] = []

      for (const result of parser.parse(chunk)) {
        results.push(result)
      }

      expect(results).toHaveLength(1)
      // Usage is returned as-is from the API (with _tokens suffix)
      expect(results[0].usage).toEqual({
        prompt_tokens: 10,
        completion_tokens: 5,
        total_tokens: 15,
      })
    })

    test('should parse tool calls', () => {
      const chunk =
        'data: {"choices":[{"delta":{"tool_calls":[{"index":0,"id":"call-1","function":{"name":"test","arguments":"{}"}}]}}]}\n\n'
      const results: StreamParseResult[] = []

      for (const result of parser.parse(chunk)) {
        results.push(result)
      }

      expect(results).toHaveLength(1)
      expect(results[0].toolCalls).toBeDefined()
      expect(results[0].toolCalls).toHaveLength(1)
      expect(results[0].toolCalls?.[0].id).toBe('call-1')
      expect(results[0].toolCalls?.[0].name).toBe('test')
    })

    test('should ignore parse errors', () => {
      const chunk = 'data: invalid-json\n\n'
      const results: StreamParseResult[] = []

      for (const result of parser.parse(chunk)) {
        results.push(result)
      }

      expect(results).toHaveLength(0)
    })
  })

  describe('reset', () => {
    test('should clear buffer', () => {
      parser.parse('partial data without newline')
      parser.reset()

      // After reset, buffer should be empty
      // We can verify by parsing more data
      const results: StreamParseResult[] = []
      for (const result of parser.parse('data: {"choices":[{"delta":{"content":"test"}}]}\n\n')) {
        results.push(result)
      }
      expect(results).toHaveLength(1)
    })
  })
})

describe('ToolCallAccumulator', () => {
  let accumulator: ToolCallAccumulator

  beforeEach(() => {
    accumulator = new ToolCallAccumulator()
  })

  describe('append', () => {
    test('should accumulate tool call chunks', () => {
      accumulator.append({ index: 0, id: 'call-1', name: 'test' })
      accumulator.append({ index: 0, arguments: '{"loc' })
      accumulator.append({ index: 0, arguments: 'ation":"Beijing"}' })

      const toolCalls = accumulator.getToolCalls()

      expect(toolCalls).toHaveLength(1)
      expect(toolCalls[0].id).toBe('call-1')
      expect(toolCalls[0].function.name).toBe('test')
      expect(toolCalls[0].function.arguments).toBe('{"location":"Beijing"}')
    })

    test('should handle multiple tool calls', () => {
      accumulator.append({ index: 0, id: 'call-1', name: 'get_weather' })
      accumulator.append({ index: 1, id: 'call-2', name: 'get_time' })

      const toolCalls = accumulator.getToolCalls()

      expect(toolCalls).toHaveLength(2)
    })

    test('should filter out incomplete tool calls', () => {
      accumulator.append({ index: 0, id: 'call-1', name: 'test' })
      accumulator.append({ index: 1, id: 'call-2' }) // missing name
      accumulator.append({ index: 2, name: 'test3' }) // missing id

      const toolCalls = accumulator.getToolCalls()

      expect(toolCalls).toHaveLength(1)
      expect(toolCalls[0].id).toBe('call-1')
    })
  })

  describe('getToolCalls', () => {
    test('should return empty array when no tool calls', () => {
      expect(accumulator.getToolCalls()).toHaveLength(0)
    })
  })

  describe('reset', () => {
    test('should clear all tool calls', () => {
      accumulator.append({ index: 0, id: 'call-1', name: 'test' })
      accumulator.reset()

      expect(accumulator.getToolCalls()).toHaveLength(0)
    })
  })
})

describe('BaseProviderAdapter', () => {
  let adapter: TestProviderAdapter

  beforeEach(() => {
    adapter = new TestProviderAdapter()
  })

  describe('decode', () => {
    test('should decode Uint8Array to string', () => {
      const buffer = new TextEncoder().encode('Hello')
      const result = (adapter as unknown as { decode: (b: Uint8Array) => string }).decode(buffer)
      expect(result).toBe('Hello')
    })
  })

  describe('parseSSELines', () => {
    test('should parse SSE lines', () => {
      const chunk = 'data: {"test":1}\ndata: [DONE]\n'
      const results: string[] = []

      const gen = (adapter as unknown as { parseSSELines: (c: string) => Generator<string> }).parseSSELines(chunk)
      for (const line of gen) {
        results.push(line)
      }

      expect(results).toHaveLength(1)
      expect(results[0]).toBe('{"test":1}')
    })
  })

  describe('parseNDJsonLines', () => {
    test('should parse NDJSON lines', () => {
      const chunk = '{"test":1}\n{"test":2}\n'
      const results: string[] = []

      const gen = (adapter as unknown as { parseNDJsonLines: (c: string) => Generator<string> }).parseNDJsonLines(chunk)
      for (const line of gen) {
        results.push(line)
      }

      expect(results).toHaveLength(2)
    })
  })

  describe('estimateTokens', () => {
    test('should estimate tokens for English text', () => {
      const estimate = (adapter as unknown as { estimateTokens: (t: string) => number }).estimateTokens('Hello world')
      expect(estimate).toBeGreaterThan(0)
    })

    test('should estimate tokens for Chinese text', () => {
      const estimate = (adapter as unknown as { estimateTokens: (t: string) => number }).estimateTokens('你好世界')
      expect(estimate).toBeGreaterThan(0)
    })
  })
})
