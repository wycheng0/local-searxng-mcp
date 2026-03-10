import { describe, test, expect, vi } from 'bun:test'
import type {
  IProviderService,
  ProviderPluginInit,
  ProviderPluginManifest,
} from '../../src/domain/provider'

describe('Provider Plugin Types', () => {
  describe('ProviderPluginInit', () => {
    test('should be a function type that accepts register callback', () => {
      // Verify ProviderPluginInit is a function type
      const fn: ProviderPluginInit = (register) => {}
      expect(typeof fn).toBe('function')
    })

    test('should accept register function that takes IProviderService', () => {
      // Create a mock provider
      const mockProvider: IProviderService = {
        name: 'test-provider',
        getConfig: vi.fn(),
        supportsModel: vi.fn().mockReturnValue(true),
        getModelCapabilities: vi.fn().mockReturnValue({
          supportsStreaming: true,
          supportsTools: true,
          supportsVision: false,
          maxContextTokens: 128000,
        }),
        streamComplete: vi.fn(),
        complete: vi.fn(),
      }

      // Test that register function works with IProviderService
      const register = (provider: IProviderService) => {
        expect(provider.name).toBe('test-provider')
      }

      register(mockProvider)
    })

    test('can be async', async () => {
      const asyncInit: ProviderPluginInit = async (register) => {
        // Simulate async operation
        await new Promise((resolve) => setTimeout(resolve, 10))
      }

      // Should be callable
      await asyncInit(() => {})
    })

    test('can be sync', () => {
      const syncInit: ProviderPluginInit = (register) => {
        // Sync operation
      }

      // Should be callable
      syncInit(() => {})
    })
  })

  describe('ProviderPluginManifest', () => {
    test('should have required name property', () => {
      const manifest: ProviderPluginManifest = {
        name: 'test-provider',
        init: () => {},
      }

      expect(manifest.name).toBe('test-provider')
    })

    test('should have optional version property', () => {
      const manifest: ProviderPluginManifest = {
        name: 'test-provider',
        version: '1.0.0',
        init: () => {},
      }

      expect(manifest.version).toBe('1.0.0')
    })

    test('should have required init property of type ProviderPluginInit', () => {
      const initFn: ProviderPluginInit = (register) => {}
      const manifest: ProviderPluginManifest = {
        name: 'test-provider',
        init: initFn,
      }

      expect(typeof manifest.init).toBe('function')
    })

    test('should be compatible with real provider plugin', () => {
      // Simulate a real plugin
      const mockProvider: IProviderService = {
        name: 'openai',
        getConfig: vi.fn().mockReturnValue({
          apiKey: 'test-key',
          baseURL: 'https://api.openai.com',
        }),
        supportsModel: vi.fn().mockReturnValue(true),
        getModelCapabilities: vi.fn().mockReturnValue({
          supportsStreaming: true,
          supportsTools: true,
          supportsVision: true,
          maxContextTokens: 128000,
        }),
        streamComplete: vi.fn(),
        complete: vi.fn(),
      }

      const manifest: ProviderPluginManifest = {
        name: 'openai-provider',
        version: '1.0.0',
        init: (register) => {
          register(mockProvider)
        },
      }

      // Execute init to verify it works
      let registeredProvider: IProviderService | null = null
      manifest.init((provider) => {
        registeredProvider = provider
      })

      expect(registeredProvider?.name).toBe('openai')
    })
  })

  describe('Type Compatibility', () => {
    test('should be compatible with IProviderService interface', () => {
      // Create a provider that implements IProviderService
      const provider: IProviderService = {
        name: 'compatible-provider',
        getConfig: vi.fn(),
        supportsModel: vi.fn(),
        getModelCapabilities: vi.fn(),
        streamComplete: vi.fn(),
        complete: vi.fn(),
      }

      // Should be usable with ProviderPluginInit's register function
      const init: ProviderPluginInit = (register) => {
        register(provider)
      }

      let result: IProviderService | undefined
      init((p) => {
        result = p
      })

      expect(result?.name).toBe('compatible-provider')
    })
  })
})
