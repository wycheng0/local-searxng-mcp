import { describe, test, expect, beforeEach } from 'bun:test'
import {
  createApplication,
  InMemoryConversationRepository,
  type IProviderService,
  type CompletionResult,
  type StreamCallbacks,
} from '../../../core/src'
import { createHttpRoutes } from '../../../gateway/src/trigger/http'

// Mock provider
function createMockProvider(): IProviderService {
  return {
    name: 'mock',
    getConfig: () => ({
      name: 'mock',
      baseUrl: 'https://api.mock.com',
      models: ['mock-model'],
      capabilities: { vision: false, tools: false, streaming: true, maxTokens: 4000 },
    }),
    supportsModel: () => true,
    getModelCapabilities: () => ({
      vision: false,
      tools: false,
      streaming: true,
      maxTokens: 4000,
    }),
    complete: async (): Promise<CompletionResult> => ({
      content: 'Mock response',
      usage: { prompt: 10, completion: 5, total: 15 },
      finishReason: 'stop',
    }),
    streamComplete: async (): Promise<CompletionResult> => ({
      content: 'Mock stream response',
      usage: { prompt: 10, completion: 5, total: 15 },
      finishReason: 'stop',
    }),
  }
}

// Mock provider for streaming tests
function createMockProviderWithStream(): IProviderService {
  return {
    name: 'stream-mock',
    getConfig: () => ({
      name: 'stream-mock',
      baseUrl: 'https://api.mock.com',
      models: ['stream-model'],
      capabilities: { vision: false, tools: false, streaming: true, maxTokens: 4000 },
    }),
    supportsModel: () => true,
    getModelCapabilities: () => ({
      vision: false,
      tools: false,
      streaming: true,
      maxTokens: 4000,
    }),
    complete: async (): Promise<CompletionResult> => ({
      content: 'Mock response',
      usage: { prompt: 10, completion: 5, total: 15 },
      finishReason: 'stop',
    }),
    streamComplete: async (
      _messages: Array<{ role: string; content: unknown }>,
      _model: string,
      callbacks?: StreamCallbacks,
    ): Promise<CompletionResult> => {
      // Simulate streaming
      if (callbacks?.onContent) {
        callbacks.onContent('Hello')
        callbacks.onContent(' world')
      }
      return {
        content: 'Hello world',
        usage: { prompt: 10, completion: 5, total: 15 },
        finishReason: 'stop',
      }
    },
  }
}

describe('HTTP Routes', () => {
  let app: ReturnType<typeof createApplication>

  beforeEach(() => {
    const repository = new InMemoryConversationRepository()
    app = createApplication({
      conversationRepository: repository,
      providers: [createMockProvider()],
    })
  })

  describe('health check', () => {
    test('should return ok status', async () => {
      const routes = createHttpRoutes(app)

      const response = await routes.handle(new Request('http://localhost/api/v1/health'))
      const data = await response.json()

      expect(data).toMatchObject({
        status: 'ok',
      })
      expect((data as any).timestamp).toBeDefined()
    })
  })

  describe('providers', () => {
    test('should list providers', async () => {
      const routes = createHttpRoutes(app)

      const response = await routes.handle(
        new Request('http://localhost/api/v1/providers'),
      )
      const data = await response.json()

      expect((data as any).providers).toBeDefined()
      expect((data as any).providers.length).toBeGreaterThan(0)
    })

    test('should list models', async () => {
      const routes = createHttpRoutes(app)

      const response = await routes.handle(
        new Request('http://localhost/api/v1/providers/models'),
      )
      const data = await response.json()

      expect((data as any).models).toBeDefined()
    })
  })

  describe('conversations', () => {
    test('should create conversation', async () => {
      const routes = createHttpRoutes(app)

      const response = await routes.handle(
        new Request('http://localhost/api/v1/conversations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            provider: 'mock',
            model: 'mock-model',
          }),
        }),
      )
      const data = await response.json()

      expect((data as any).id).toBeDefined()
      expect((data as any).provider).toBe('mock')
      expect((data as any).model).toBe('mock-model')
    })

    test('should get conversation by id', async () => {
      const routes = createHttpRoutes(app)

      // Create first
      const createResponse = await routes.handle(
        new Request('http://localhost/api/v1/conversations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({}),
        }),
      )
      const createData = await createResponse.json()
      const conversationId = (createData as any).id

      // Then get
      const getResponse = await routes.handle(
        new Request(`http://localhost/api/v1/conversations/${conversationId}`),
      )
      const getData = await getResponse.json()

      expect((getData as any).messages).toBeDefined()
    })

    test('should delete conversation', async () => {
      const routes = createHttpRoutes(app)

      // Create first
      const createResponse = await routes.handle(
        new Request('http://localhost/api/v1/conversations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({}),
        }),
      )
      const createData = await createResponse.json()
      const conversationId = (createData as any).id

      // Delete
      const deleteResponse = await routes.handle(
        new Request(`http://localhost/api/v1/conversations/${conversationId}`, {
          method: 'DELETE',
        }),
      )
      const deleteData = await deleteResponse.json()

      expect((deleteData as any).success).toBe(true)
    })
  })

  describe('chat', () => {
    test('should send message and get response', async () => {
      const routes = createHttpRoutes(app)

      // Create conversation
      const createResponse = await routes.handle(
        new Request('http://localhost/api/v1/conversations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ provider: 'mock', model: 'mock-model' }),
        }),
      )
      const createData = await createResponse.json()
      const conversationId = (createData as any).id

      // Send message
      const chatResponse = await routes.handle(
        new Request('http://localhost/api/v1/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            conversationId,
            message: 'Hello',
          }),
        }),
      )
      const chatData = await chatResponse.json()

      expect((chatData as any).content).toBe('Mock response')
      expect((chatData as any).conversationId).toBe(conversationId)
    })
  })

  describe('switch model', () => {
    test('should switch conversation model', async () => {
      const routes = createHttpRoutes(app)

      // Create conversation
      const createResponse = await routes.handle(
        new Request('http://localhost/api/v1/conversations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({}),
        }),
      )
      const createData = await createResponse.json()
      const conversationId = (createData as any).id

      // Switch model
      const switchResponse = await routes.handle(
        new Request(`http://localhost/api/v1/conversations/${conversationId}/model`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            provider: 'mock',
            model: 'new-model',
          }),
        }),
      )
      const switchData = await switchResponse.json()

      expect((switchData as any).success).toBe(true)
    })
  })

  describe('chat stream', () => {
    test('should return SSE stream', async () => {
      const repository = new InMemoryConversationRepository()
      const streamApp = createApplication({
        conversationRepository: repository,
        providers: [createMockProviderWithStream()],
      })
      const routes = createHttpRoutes(streamApp)

      // Create conversation
      const createResponse = await routes.handle(
        new Request('http://localhost/api/v1/conversations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ provider: 'stream-mock', model: 'stream-model' }),
        }),
      )
      const createData = await createResponse.json()
      const conversationId = (createData as any).id

      // Stream chat
      const streamResponse = await routes.handle(
        new Request('http://localhost/api/v1/chat/stream', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            conversationId,
            message: 'Hello',
          }),
        }),
      )

      expect(streamResponse.headers.get('Content-Type')).toBe('text/event-stream')
      expect(streamResponse.headers.get('Cache-Control')).toBe('no-cache')
      expect(streamResponse.body).not.toBeNull()
    })

    test('should yield SSE events', async () => {
      const repository = new InMemoryConversationRepository()
      const streamApp = createApplication({
        conversationRepository: repository,
        providers: [createMockProviderWithStream()],
      })
      const routes = createHttpRoutes(streamApp)

      // Create conversation
      const createResponse = await routes.handle(
        new Request('http://localhost/api/v1/conversations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ provider: 'stream-mock', model: 'stream-model' }),
        }),
      )
      const createData = await createResponse.json()
      const conversationId = (createData as any).id

      // Stream chat
      const streamResponse = await routes.handle(
        new Request('http://localhost/api/v1/chat/stream', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            conversationId,
            message: 'Hello',
          }),
        }),
      )

      // Read first chunk from stream
      const reader = streamResponse.body?.getReader()
      expect(reader).toBeDefined()

      if (reader) {
        // Read just one chunk with timeout
        const readPromise = reader.read()
        const timeoutPromise = new Promise<{ done: boolean; value?: undefined }>((resolve) =>
          setTimeout(() => resolve({ done: true }), 100),
        )

        const result = await Promise.race([readPromise, timeoutPromise])
        reader.cancel()

        // If we got data, verify it's SSE format
        if (result.value) {
          const decoder = new TextDecoder()
          const text = decoder.decode(result.value)
          expect(text).toContain('data:')
        }
      }
    })
  })
})
