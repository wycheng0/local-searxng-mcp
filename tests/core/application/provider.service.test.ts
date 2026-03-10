import { describe, test, expect, beforeEach, mock } from 'bun:test'
import { ProviderService } from '../../../core/src/application/provider.service'
import type { IProviderService, ProviderConfig } from '../../../core/src/domain'

function createMockProvider(
  name: string,
  models: string[] = ['model-1'],
  options: { vision?: boolean; tools?: boolean } = {},
): IProviderService {
  return {
    name,
    getConfig: () =>
      ({
        name,
        baseUrl: `https://api.${name}.com`,
        models,
        capabilities: {
          vision: options.vision ?? false,
          tools: options.tools ?? false,
          streaming: true,
          maxTokens: 4000,
        },
      }) as ProviderConfig,
    supportsModel: (model: string) => models.includes(model),
    getModelCapabilities: () => ({
      vision: options.vision ?? false,
      tools: options.tools ?? false,
      streaming: true,
      maxTokens: 4000,
    }),
    complete: mock(async () => ({
      content: 'response',
      usage: { prompt: 10, completion: 5, total: 15 },
      finishReason: 'stop',
    })),
    streamComplete: mock(async () => ({
      content: 'stream response',
      usage: { prompt: 10, completion: 5, total: 15 },
      finishReason: 'stop',
    })),
  }
}

describe('ProviderService', () => {
  let providerService: ProviderService

  beforeEach(() => {
    providerService = new ProviderService()
  })

  describe('register', () => {
    test('should register provider', () => {
      const provider = createMockProvider('test')
      providerService.register(provider)

      expect(providerService.get('test')).toBe(provider)
    })

    test('should overwrite existing provider', () => {
      const provider1 = createMockProvider('test', ['model-1'])
      const provider2 = createMockProvider('test', ['model-2'])

      providerService.register(provider1)
      providerService.register(provider2)

      const config = providerService.get('test')?.getConfig()
      expect(config?.models).toEqual(['model-2'])
    })
  })

  describe('unregister', () => {
    test('should unregister provider', () => {
      const provider = createMockProvider('test')
      providerService.register(provider)

      providerService.unregister('test')

      expect(providerService.get('test')).toBeUndefined()
    })

    test('should do nothing for non-existent provider', () => {
      providerService.unregister('non-existent')
      // Should not throw
    })
  })

  describe('get', () => {
    test('should return undefined for non-existent provider', () => {
      expect(providerService.get('non-existent')).toBeUndefined()
    })

    test('should return registered provider', () => {
      const provider = createMockProvider('test')
      providerService.register(provider)

      expect(providerService.get('test')).toBe(provider)
    })
  })

  describe('getAll', () => {
    test('should return empty array when no providers', () => {
      expect(providerService.getAll()).toHaveLength(0)
    })

    test('should return all providers', () => {
      const provider1 = createMockProvider('test1')
      const provider2 = createMockProvider('test2')

      providerService.register(provider1)
      providerService.register(provider2)

      const all = providerService.getAll()
      expect(all).toHaveLength(2)
    })
  })

  describe('getAllInfo', () => {
    test('should return provider info for all providers', async () => {
      const provider1 = createMockProvider('test1', ['model-1', 'model-2'])
      const provider2 = createMockProvider('test2', ['model-3'])

      providerService.register(provider1)
      providerService.register(provider2)

      const infos = await providerService.getAllInfo()

      expect(infos).toHaveLength(2)
      expect(infos.find((i) => i.name === 'test1')?.config.models).toEqual([
        'model-1',
        'model-2',
      ])
      expect(infos.find((i) => i.name === 'test2')?.config.models).toEqual([
        'model-3',
      ])
    })

    test('should check provider availability', async () => {
      const provider = createMockProvider('test')
      providerService.register(provider)

      const infos = await providerService.getAllInfo()

      expect(infos[0].isAvailable).toBe(true)
    })
  })

  describe('checkHealth', () => {
    test('should return true for healthy provider', async () => {
      const provider = createMockProvider('test')
      providerService.register(provider)

      const isHealthy = await providerService.checkHealth(provider)

      expect(isHealthy).toBe(true)
    })

    test('should return false for provider that throws', async () => {
      const unhealthyProvider = {
        ...createMockProvider('unhealthy'),
        getConfig: () => {
          throw new Error('Not available')
        },
      }

      const isHealthy = await providerService.checkHealth(unhealthyProvider)

      expect(isHealthy).toBe(false)
    })
  })

  describe('getAllModels', () => {
    test('should return empty array when no providers', () => {
      expect(providerService.getAllModels()).toHaveLength(0)
    })

    test('should return all models from all providers', () => {
      const provider1 = createMockProvider('test1', ['model-1', 'model-2'])
      const provider2 = createMockProvider('test2', ['model-3'])

      providerService.register(provider1)
      providerService.register(provider2)

      const models = providerService.getAllModels()

      expect(models).toHaveLength(3)
      expect(models.map((m) => m.name)).toContain('model-1')
      expect(models.map((m) => m.name)).toContain('model-2')
      expect(models.map((m) => m.name)).toContain('model-3')
    })

    test('should include capabilities for each model', () => {
      const provider = createMockProvider('test', ['vision-model'], {
        vision: true,
        tools: true,
      })
      providerService.register(provider)

      const models = providerService.getAllModels()

      expect(models[0].capabilities.vision).toBe(true)
      expect(models[0].capabilities.tools).toBe(true)
    })
  })

  describe('findProviderForModel', () => {
    test('should return undefined when no providers', () => {
      expect(providerService.findProviderForModel('model-1')).toBeUndefined()
    })

    test('should find provider for model', () => {
      const provider1 = createMockProvider('test1', ['model-1', 'model-2'])
      const provider2 = createMockProvider('test2', ['model-3'])

      providerService.register(provider1)
      providerService.register(provider2)

      const found = providerService.findProviderForModel('model-2')

      expect(found?.name).toBe('test1')
    })

    test('should return undefined for unknown model', () => {
      const provider = createMockProvider('test', ['model-1'])
      providerService.register(provider)

      expect(providerService.findProviderForModel('unknown-model')).toBeUndefined()
    })
  })

  describe('getRecommendedModels', () => {
    test('should return empty array when no providers', () => {
      expect(providerService.getRecommendedModels()).toHaveLength(0)
    })

    test('should return models in priority order', () => {
      const ollamaProvider = createMockProvider('ollama', ['llama2'])
      const deepseekProvider = createMockProvider('deepseek', ['deepseek-chat'])
      const openaiProvider = createMockProvider('openai', ['gpt-4'])

      providerService.register(ollamaProvider)
      providerService.register(deepseekProvider)
      providerService.register(openaiProvider)

      const recommendations = providerService.getRecommendedModels()

      // OpenAI should come first
      expect(recommendations[0].provider).toBe('openai')
    })

    test('should deduplicate models across providers', () => {
      const provider1 = createMockProvider('openai', ['gpt-4', 'shared-model'])
      const provider2 = createMockProvider('deepseek', ['shared-model', 'deepseek-chat'])

      providerService.register(provider1)
      providerService.register(provider2)

      const recommendations = providerService.getRecommendedModels()

      const sharedCount = recommendations.filter((m) => m.name === 'shared-model').length
      expect(sharedCount).toBe(1)
    })

    test('should skip unavailable providers', () => {
      const openaiProvider = createMockProvider('openai', ['gpt-4'])

      providerService.register(openaiProvider)
      // deepseek and ollama not registered

      const recommendations = providerService.getRecommendedModels()

      expect(recommendations).toHaveLength(1)
      expect(recommendations[0].provider).toBe('openai')
    })
  })

  describe('supportsVision', () => {
    test('should return true for vision-capable model', () => {
      const provider = createMockProvider('test', ['vision-model'], { vision: true })
      providerService.register(provider)

      expect(providerService.supportsVision('test', 'vision-model')).toBe(true)
    })

    test('should return false for non-vision model', () => {
      const provider = createMockProvider('test', ['text-model'], { vision: false })
      providerService.register(provider)

      expect(providerService.supportsVision('test', 'text-model')).toBe(false)
    })

    test('should return false for unknown provider', () => {
      expect(providerService.supportsVision('unknown', 'model')).toBe(false)
    })
  })

  describe('supportsTools', () => {
    test('should return true for tools-capable model', () => {
      const provider = createMockProvider('test', ['tools-model'], { tools: true })
      providerService.register(provider)

      expect(providerService.supportsTools('test', 'tools-model')).toBe(true)
    })

    test('should return false for non-tools model', () => {
      const provider = createMockProvider('test', ['text-model'], { tools: false })
      providerService.register(provider)

      expect(providerService.supportsTools('test', 'text-model')).toBe(false)
    })

    test('should return false for unknown provider', () => {
      expect(providerService.supportsTools('unknown', 'model')).toBe(false)
    })
  })
})
