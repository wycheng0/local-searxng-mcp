import { describe, test, expect } from 'bun:test'
import { Message } from '../../../core/src/domain/message'

describe('Message', () => {
  describe('constructor', () => {
    test('should create message with default values', () => {
      const message = new Message({
        role: 'user',
        content: 'Hello',
      })

      expect(message.role).toBe('user')
      expect(message.content).toBe('Hello')
      expect(message.id).toBeDefined()
      expect(message.createdAt).toBeInstanceOf(Date)
    })

    test('should create message with custom values', () => {
      const id = 'custom-id'
      const createdAt = new Date('2024-01-01')

      const message = new Message({
        id,
        role: 'assistant',
        content: 'Hi there',
        createdAt,
      })

      expect(message.id).toBe(id)
      expect(message.role).toBe('assistant')
      expect(message.createdAt).toBe(createdAt)
    })

    test('should accept ContentPart array as content', () => {
      const content = [
        { type: 'text' as const, text: 'Hello' },
        { type: 'image_url' as const, image_url: { url: 'https://example.com/image.png' } },
      ]

      const message = new Message({
        role: 'user',
        content,
      })

      expect(message.content).toEqual(content)
    })
  })

  describe('role checks', () => {
    test('isSystem should return true for system role', () => {
      const message = new Message({ role: 'system', content: 'System prompt' })
      expect(message.isSystem()).toBe(true)
      expect(message.isUser()).toBe(false)
      expect(message.isAssistant()).toBe(false)
    })

    test('isUser should return true for user role', () => {
      const message = new Message({ role: 'user', content: 'User message' })
      expect(message.isUser()).toBe(true)
      expect(message.isSystem()).toBe(false)
    })

    test('isAssistant should return true for assistant role', () => {
      const message = new Message({ role: 'assistant', content: 'Assistant response' })
      expect(message.isAssistant()).toBe(true)
    })

    test('isTool should return true for tool role', () => {
      const message = new Message({ role: 'tool', content: 'Tool result' })
      expect(message.isTool()).toBe(true)
    })
  })

  describe('toApiFormat', () => {
    test('should return object with role and content', () => {
      const message = new Message({ role: 'user', content: 'Hello' })
      const apiFormat = message.toApiFormat()

      expect(apiFormat).toEqual({
        role: 'user',
        content: 'Hello',
      })
    })
  })

  describe('getTextContent', () => {
    test('should return string content as is', () => {
      const message = new Message({ role: 'user', content: 'Hello world' })
      expect(message.getTextContent()).toBe('Hello world')
    })

    test('should extract text from ContentPart array', () => {
      const message = new Message({
        role: 'user',
        content: [
          { type: 'text', text: 'Hello' },
          { type: 'text', text: 'world' },
          { type: 'image_url', image_url: { url: 'https://example.com/image.png' } },
        ],
      })

      expect(message.getTextContent()).toBe('Helloworld')
    })
  })

  describe('serialization', () => {
    test('should serialize to JSON and back', () => {
      const original = new Message({
        role: 'user',
        content: 'Hello',
      })

      const json = original.toJSON()
      const restored = Message.fromJSON(json as Record<string, unknown>)

      expect(restored.id).toBe(original.id)
      expect(restored.role).toBe(original.role)
      expect(restored.content).toBe(original.content)
    })
  })
})
