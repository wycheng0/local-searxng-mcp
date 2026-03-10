import { describe, test, expect, beforeEach } from 'bun:test'
import { Completion } from '../../../core/src/domain/completion'

describe('Completion', () => {
  let completion: Completion

  beforeEach(() => {
    completion = new Completion({
      model: 'gpt-4o',
      provider: 'openai',
    })
  })

  describe('constructor', () => {
    test('should create completion with default values', () => {
      expect(completion.id).toBeDefined()
      expect(completion.model).toBe('gpt-4o')
      expect(completion.provider).toBe('openai')
      expect(completion.status).toBe('pending')
      expect(completion.content).toBe('')
      expect(completion.toolCalls).toEqual([])
      expect(completion.usage).toBeUndefined()
      expect(completion.error).toBeUndefined()
      expect(completion.isFinished).toBe(false)
    })
  })

  describe('startStreaming', () => {
    test('should change status from pending to streaming', () => {
      expect(completion.status).toBe('pending')
      completion.startStreaming()
      expect(completion.status).toBe('streaming')
    })

    test('should throw error if not in pending status', () => {
      completion.startStreaming()
      expect(() => completion.startStreaming()).toThrow()
    })
  })

  describe('appendContent', () => {
    test('should append content when streaming', () => {
      completion.startStreaming()
      completion.appendContent('Hello')
      expect(completion.content).toBe('Hello')

      completion.appendContent(' world')
      expect(completion.content).toBe('Hello world')
    })

    test('should throw error if not streaming', () => {
      expect(() => completion.appendContent('test')).toThrow()
    })
  })

  describe('appendToolCall', () => {
    test('should append tool call when streaming', () => {
      completion.startStreaming()
      completion.appendToolCall({
        id: 'tc-1',
        type: 'function',
        function: { name: 'get_weather', arguments: '{}' },
      })

      expect(completion.toolCalls).toHaveLength(1)
      expect(completion.toolCalls[0].id).toBe('tc-1')
    })
  })

  describe('complete', () => {
    test('should change status to completed', () => {
      completion.startStreaming()
      completion.appendContent('Response')

      const usage = { prompt: 10, completion: 5, total: 15 }
      completion.complete(usage)

      expect(completion.status).toBe('completed')
      expect(completion.usage).toEqual(usage)
      expect(completion.isFinished).toBe(true)
      expect(completion.finishedAt).toBeDefined()
    })

    test('should throw error if not streaming', () => {
      expect(() => completion.complete()).toThrow()
    })
  })

  describe('fail', () => {
    test('should change status to failed with error message', () => {
      completion.fail('API error')

      expect(completion.status).toBe('failed')
      expect(completion.error).toBe('API error')
      expect(completion.isFinished).toBe(true)
    })

    test('can fail from any status', () => {
      completion.startStreaming()
      completion.fail('Stream error')
      expect(completion.status).toBe('failed')
    })
  })

  describe('serialization', () => {
    test('should serialize to JSON and back', () => {
      completion.startStreaming()
      completion.appendContent('Hello')
      completion.complete({ prompt: 10, completion: 5, total: 15 })

      const json = completion.toJSON()
      const restored = Completion.fromJSON(json as Record<string, unknown>)

      expect(restored.id).toBe(completion.id)
      expect(restored.model).toBe(completion.model)
      expect(restored.status).toBe('completed')
      expect(restored.content).toBe('Hello')
      expect(restored.usage?.total).toBe(15)
    })
  })
})
