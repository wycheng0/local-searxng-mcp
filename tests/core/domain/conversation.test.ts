import { describe, test, expect, beforeEach } from 'bun:test'
import { Conversation } from '../../../core/src/domain/conversation'

describe('Conversation', () => {
  let conversation: Conversation

  beforeEach(() => {
    conversation = new Conversation()
  })

  describe('constructor', () => {
    test('should create conversation with default values', () => {
      expect(conversation.id).toBeDefined()
      expect(conversation.provider).toBe('openai')
      expect(conversation.model).toBe('gpt-4o')
      expect(conversation.contextWindow).toBe(128000)
      expect(conversation.messages).toHaveLength(0)
      expect(conversation.completions).toHaveLength(0)
      expect(conversation.isDeleted).toBe(false)
    })

    test('should create conversation with custom config', () => {
      const conv = new Conversation({
        provider: 'deepseek',
        model: 'deepseek-chat',
        contextWindow: 64000,
        systemPrompt: 'You are helpful.',
      })

      expect(conv.provider).toBe('deepseek')
      expect(conv.model).toBe('deepseek-chat')
      expect(conv.contextWindow).toBe(64000)
      expect(conv.messages).toHaveLength(1)
      expect(conv.messages[0].isSystem()).toBe(true)
    })
  })

  describe('addUserMessage', () => {
    test('should add user message', () => {
      const message = conversation.addUserMessage('Hello')

      expect(conversation.messages).toHaveLength(1)
      expect(message.role).toBe('user')
      expect(message.content).toBe('Hello')
    })

    test('should update updatedAt timestamp', async () => {
      const before = conversation.updatedAt
      await new Promise((r) => setTimeout(r, 10))
      conversation.addUserMessage('Hello')

      expect(conversation.updatedAt.getTime()).toBeGreaterThan(before.getTime())
    })
  })

  describe('addSystemMessage', () => {
    test('should add system message at the beginning', () => {
      conversation.addSystemMessage('System prompt')
      conversation.addUserMessage('Hello')

      expect(conversation.messages).toHaveLength(2)
      expect(conversation.messages[0].isSystem()).toBe(true)
    })

    test('should throw if system message already exists', () => {
      conversation.addSystemMessage('First system')
      expect(() => conversation.addSystemMessage('Second system')).toThrow(
        'System message already exists',
      )
    })

    test('should throw if messages already exist', () => {
      conversation.addUserMessage('Hello')
      expect(() => conversation.addSystemMessage('System')).toThrow(
        'System message must be the first message',
      )
    })
  })

  describe('requestCompletion', () => {
    test('should create a new completion', () => {
      const completion = conversation.requestCompletion()

      expect(conversation.completions).toHaveLength(1)
      expect(completion.model).toBe(conversation.model)
      expect(completion.provider).toBe(conversation.provider)
      expect(conversation.currentCompletion).toBe(completion)
    })

    test('should throw if another completion is in progress', () => {
      conversation.requestCompletion()
      expect(() => conversation.requestCompletion()).toThrow(
        'another completion is in progress',
      )
    })
  })

  describe('receiveStreamChunk', () => {
    test('should start streaming and append content', () => {
      conversation.requestCompletion()
      conversation.receiveStreamChunk('Hello')
      conversation.receiveStreamChunk(' world')

      expect(conversation.currentCompletion?.content).toBe('Hello world')
      expect(conversation.currentCompletion?.status).toBe('streaming')
    })

    test('should throw if no active completion', () => {
      expect(() => conversation.receiveStreamChunk('test')).toThrow('No active completion')
    })
  })

  describe('addToolMessage', () => {
    test('should add tool message with tool call id', () => {
      conversation.addUserMessage('Hello')
      const toolMessage = conversation.addToolMessage('call-123', 'Tool result')

      expect(conversation.messages).toHaveLength(2)
      expect(toolMessage.role).toBe('tool')
      expect(toolMessage.isTool()).toBe(true)
    })

    test('should throw when deleted', () => {
      conversation.delete()
      expect(() => conversation.addToolMessage('call-123', 'result')).toThrow(
        'Cannot operate on deleted conversation',
      )
    })
  })

  describe('receiveToolCall', () => {
    test('should receive tool call during completion', () => {
      conversation.requestCompletion()
      conversation.receiveToolCall({
        id: 'call-1',
        type: 'function',
        function: { name: 'get_weather', arguments: '{"location": "Beijing"}' },
      })

      expect(conversation.currentCompletion?.toolCalls).toHaveLength(1)
      expect(conversation.currentCompletion?.toolCalls[0].function.name).toBe('get_weather')
    })

    test('should start streaming when receiving tool call in pending state', () => {
      conversation.requestCompletion()
      expect(conversation.currentCompletion?.status).toBe('pending')

      conversation.receiveToolCall({
        id: 'call-1',
        type: 'function',
        function: { name: 'test', arguments: '{}' },
      })

      expect(conversation.currentCompletion?.status).toBe('streaming')
    })

    test('should throw if no active completion', () => {
      expect(() =>
        conversation.receiveToolCall({
          id: 'call-1',
          type: 'function',
          function: { name: 'test', arguments: '{}' },
        }),
      ).toThrow('No active completion to receive tool call')
    })

    test('should throw when deleted', () => {
      conversation.requestCompletion()
      conversation.delete()
      expect(() =>
        conversation.receiveToolCall({
          id: 'call-1',
          type: 'function',
          function: { name: 'test', arguments: '{}' },
        }),
      ).toThrow('Cannot operate on deleted conversation')
    })
  })

  describe('setContextWindow', () => {
    test('should set context window size', () => {
      conversation.setContextWindow(64000)
      expect(conversation.contextWindow).toBe(64000)
    })

    test('should throw for non-positive size', () => {
      expect(() => conversation.setContextWindow(0)).toThrow('Context window must be positive')
      expect(() => conversation.setContextWindow(-1)).toThrow('Context window must be positive')
    })

    test('should throw when deleted', () => {
      conversation.delete()
      expect(() => conversation.setContextWindow(64000)).toThrow(
        'Cannot operate on deleted conversation',
      )
    })
  })

  describe('finalizeCompletion', () => {
    test('should complete and create assistant message', () => {
      conversation.addUserMessage('Hello')
      conversation.requestCompletion()
      conversation.receiveStreamChunk('Hi there')

      const usage = { prompt: 10, completion: 5, total: 15 }
      const assistantMessage = conversation.finalizeCompletion(usage)

      expect(assistantMessage.role).toBe('assistant')
      expect(assistantMessage.content).toBe('Hi there')
      expect(conversation.messages).toHaveLength(2)
      expect(conversation.currentCompletion).toBeUndefined()
      expect(conversation.totalTokenUsage).toEqual(usage)
    })
  })

  describe('cancelCompletion', () => {
    test('should cancel active completion', () => {
      conversation.requestCompletion()
      conversation.receiveStreamChunk('test')
      conversation.cancelCompletion()

      expect(conversation.currentCompletion).toBeUndefined()
      expect(conversation.completions[0].status).toBe('failed')
    })
  })

  describe('switchProvider', () => {
    test('should change provider and model', () => {
      conversation.switchProvider('deepseek', 'deepseek-chat')

      expect(conversation.provider).toBe('deepseek')
      expect(conversation.model).toBe('deepseek-chat')
    })
  })

  describe('delete/restore', () => {
    test('should soft delete conversation', () => {
      conversation.delete()
      expect(conversation.isDeleted).toBe(true)
    })

    test('should throw on operations when deleted', () => {
      conversation.delete()
      expect(() => conversation.addUserMessage('test')).toThrow(
        'Cannot operate on deleted conversation',
      )
    })

    test('should restore deleted conversation', () => {
      conversation.delete()
      conversation.restore()
      expect(conversation.isDeleted).toBe(false)
    })
  })

  describe('getApiMessages', () => {
    test('should return messages in API format', () => {
      conversation.addSystemMessage('System')
      conversation.addUserMessage('Hello')

      const apiMessages = conversation.getApiMessages()

      expect(apiMessages).toHaveLength(2)
      expect(apiMessages[0]).toEqual({ role: 'system', content: 'System' })
      expect(apiMessages[1]).toEqual({ role: 'user', content: 'Hello' })
    })
  })

  describe('query methods', () => {
    beforeEach(() => {
      conversation.addSystemMessage('System')
      conversation.addUserMessage('Hello')
    })

    test('getLastMessage should return last message', () => {
      const last = conversation.getLastMessage()
      expect(last?.content).toBe('Hello')
    })

    test('getSystemMessage should return system message', () => {
      const system = conversation.getSystemMessage()
      expect(system?.content).toBe('System')
    })

    test('getLastUserMessage should return last user message', () => {
      conversation.addAssistantMessage('Hi')
      conversation.addUserMessage('How are you?')

      const lastUser = conversation.getLastUserMessage()
      expect(lastUser?.content).toBe('How are you?')
    })

    test('getMessageById should return message by id', () => {
      const msg = conversation.addUserMessage('Test')
      const found = conversation.getMessageById(msg.id)
      expect(found?.id).toBe(msg.id)
    })

    test('getMessageById should return undefined for non-existent id', () => {
      const found = conversation.getMessageById('non-existent')
      expect(found).toBeUndefined()
    })

    test('getCompletionById should return completion by id', () => {
      const completion = conversation.requestCompletion()
      const found = conversation.getCompletionById(completion.id)
      expect(found?.id).toBe(completion.id)
    })

    test('getCompletionById should return undefined for non-existent id', () => {
      const found = conversation.getCompletionById('non-existent')
      expect(found).toBeUndefined()
    })
  })

  describe('serialization', () => {
    test('should serialize to JSON and back', () => {
      conversation.addSystemMessage('System')
      conversation.addUserMessage('Hello')
      conversation.requestCompletion()
      conversation.receiveStreamChunk('Hi')
      conversation.finalizeCompletion({ prompt: 10, completion: 5, total: 15 })

      const json = conversation.toJSON()
      const restored = Conversation.fromJSON(json as Record<string, unknown>)

      expect(restored.id).toBe(conversation.id)
      expect(restored.messages).toHaveLength(3)
      expect(restored.completions).toHaveLength(1)
      expect(restored.totalTokenUsage.total).toBe(15)
    })
  })

  describe('complete flow', () => {
    test('should handle complete conversation flow', () => {
      // Create conversation with system prompt
      const conv = new Conversation({
        provider: 'deepseek',
        model: 'deepseek-chat',
        systemPrompt: 'You are a helpful assistant.',
      })

      // User sends message
      conv.addUserMessage('What is 2+2?')

      // Request completion
      conv.requestCompletion()

      // Simulate streaming
      conv.receiveStreamChunk('2')
      conv.receiveStreamChunk('+')
      conv.receiveStreamChunk('2')
      conv.receiveStreamChunk(' equals')
      conv.receiveStreamChunk(' 4')

      // Finalize
      const assistantMsg = conv.finalizeCompletion({
        prompt: 20,
        completion: 10,
        total: 30,
      })

      // Assertions
      expect(conv.messages).toHaveLength(3) // system + user + assistant
      expect(assistantMsg.content).toBe('2+2 equals 4')
      expect(conv.totalTokenUsage.total).toBe(30)
      expect(conv.messageCount).toBe(3)
      expect(conv.completionCount).toBe(1)
    })
  })
})
