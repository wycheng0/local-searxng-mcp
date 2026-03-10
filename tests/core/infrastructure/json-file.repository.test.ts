import { describe, test, expect, beforeEach, afterEach } from 'bun:test'
import { existsSync, mkdirSync, rmSync } from 'fs'
import { join } from 'path'
import { JsonFileConversationRepository } from '../../../core/src/infrastructure/repository/json-file'
import { Conversation } from '../../../core/src/domain/conversation'

describe('JsonFileConversationRepository', () => {
  let repository: JsonFileConversationRepository
  const testDataDir = './test-data/conversations'

  beforeEach(() => {
    // Clean up test directory
    if (existsSync(testDataDir)) {
      rmSync(testDataDir, { recursive: true })
    }
    mkdirSync(testDataDir, { recursive: true })
    repository = new JsonFileConversationRepository(testDataDir)
  })

  afterEach(() => {
    // Clean up test directory
    if (existsSync(testDataDir)) {
      rmSync(testDataDir, { recursive: true })
    }
  })

  describe('constructor', () => {
    test('should create data directory if not exists', () => {
      const newDir = './test-data/new-conversations'
      if (existsSync(newDir)) {
        rmSync(newDir, { recursive: true })
      }

      new JsonFileConversationRepository(newDir)

      expect(existsSync(newDir)).toBe(true)

      // Cleanup
      rmSync(newDir, { recursive: true })
    })

    test('should use default data directory', () => {
      const defaultRepo = new JsonFileConversationRepository()
      expect(defaultRepo).toBeDefined()
    })
  })

  describe('save', () => {
    test('should save conversation to file', async () => {
      const conversation = new Conversation()
      await repository.save(conversation)

      const filePath = join(testDataDir, `${conversation.id}.json`)
      expect(existsSync(filePath)).toBe(true)
    })

    test('should save conversation with all data', async () => {
      const conversation = new Conversation({
        provider: 'deepseek',
        model: 'deepseek-chat',
        systemPrompt: 'System',
      })
      conversation.addUserMessage('Hello')

      await repository.save(conversation)

      const found = await repository.findById(conversation.id)
      expect(found).not.toBeNull()
      expect(found?.provider).toBe('deepseek')
      expect(found?.model).toBe('deepseek-chat')
      expect(found?.messages).toHaveLength(2)
    })
  })

  describe('findById', () => {
    test('should find conversation by id', async () => {
      const conversation = new Conversation()
      await repository.save(conversation)

      const found = await repository.findById(conversation.id)

      expect(found).not.toBeNull()
      expect(found?.id).toBe(conversation.id)
    })

    test('should return null for non-existent id', async () => {
      const found = await repository.findById('non-existent')
      expect(found).toBeNull()
    })

    test('should return null for corrupted file', async () => {
      // Create a file with invalid JSON
      const filePath = join(testDataDir, 'corrupted.json')
      const fs = await import('fs')
      fs.writeFileSync(filePath, 'invalid json', 'utf-8')

      const found = await repository.findById('corrupted')
      expect(found).toBeNull()
    })
  })

  describe('exists', () => {
    test('should return true for existing conversation', async () => {
      const conversation = new Conversation()
      await repository.save(conversation)

      expect(await repository.exists(conversation.id)).toBe(true)
    })

    test('should return false for non-existent conversation', async () => {
      expect(await repository.exists('non-existent')).toBe(false)
    })
  })

  describe('delete', () => {
    test('should delete conversation file', async () => {
      const conversation = new Conversation()
      await repository.save(conversation)

      await repository.delete(conversation.id)

      expect(await repository.findById(conversation.id)).toBeNull()
    })

    test('should handle non-existent file', async () => {
      // Should not throw
      await repository.delete('non-existent')
    })
  })

  describe('findByUserId', () => {
    test('should return empty array for user with no conversations', async () => {
      const conversations = await repository.findByUserId('user-1')
      expect(conversations).toHaveLength(0)
    })

    test('should return conversations for user', async () => {
      const conv1 = new Conversation()
      const conv2 = new Conversation()

      await repository.save(conv1)
      await repository.save(conv2)

      repository.linkConversationToUser(conv1.id, 'user-1')
      repository.linkConversationToUser(conv2.id, 'user-1')

      const conversations = await repository.findByUserId('user-1')
      expect(conversations).toHaveLength(2)
    })

    test('should filter deleted conversations', async () => {
      const conv1 = new Conversation()
      const conv2 = new Conversation()
      conv2.delete()

      await repository.save(conv1)
      await repository.save(conv2)

      repository.linkConversationToUser(conv1.id, 'user-1')
      repository.linkConversationToUser(conv2.id, 'user-1')

      const conversations = await repository.findByUserId('user-1')
      expect(conversations).toHaveLength(1)

      const allConversations = await repository.findByUserId('user-1', {
        includeDeleted: true,
      })
      expect(allConversations).toHaveLength(2)
    })

    test('should support pagination', async () => {
      for (let i = 0; i < 5; i++) {
        const conv = new Conversation()
        await repository.save(conv)
        repository.linkConversationToUser(conv.id, 'user-1')
      }

      const page1 = await repository.findByUserId('user-1', { limit: 2, offset: 0 })
      const page2 = await repository.findByUserId('user-1', { limit: 2, offset: 2 })

      expect(page1).toHaveLength(2)
      expect(page2).toHaveLength(2)
    })

    test('should support ordering', async () => {
      const conv1 = new Conversation()
      await new Promise((r) => setTimeout(r, 20))
      const conv2 = new Conversation()

      await repository.save(conv1)
      await repository.save(conv2)

      repository.linkConversationToUser(conv1.id, 'user-1')
      repository.linkConversationToUser(conv2.id, 'user-1')

      const desc = await repository.findByUserId('user-1', {
        orderBy: 'createdAt',
        orderDirection: 'desc',
      })
      const asc = await repository.findByUserId('user-1', {
        orderBy: 'createdAt',
        orderDirection: 'asc',
      })

      // desc should have most recent first
      expect(desc[0].createdAt.getTime()).toBeGreaterThanOrEqual(desc[1].createdAt.getTime())
      // asc should have oldest first
      expect(asc[0].createdAt.getTime()).toBeLessThanOrEqual(asc[1].createdAt.getTime())
    })
  })

  describe('countByUserId', () => {
    test('should return 0 for user with no conversations', async () => {
      const count = await repository.countByUserId('user-1')
      expect(count).toBe(0)
    })

    test('should return count of conversations', async () => {
      const conv1 = new Conversation()
      const conv2 = new Conversation()

      await repository.save(conv1)
      await repository.save(conv2)

      repository.linkConversationToUser(conv1.id, 'user-1')
      repository.linkConversationToUser(conv2.id, 'user-1')

      const count = await repository.countByUserId('user-1')
      expect(count).toBe(2)
    })

    test('should exclude deleted by default', async () => {
      const conv1 = new Conversation()
      const conv2 = new Conversation()
      conv2.delete()

      await repository.save(conv1)
      await repository.save(conv2)

      repository.linkConversationToUser(conv1.id, 'user-1')
      repository.linkConversationToUser(conv2.id, 'user-1')

      const count = await repository.countByUserId('user-1')
      expect(count).toBe(1)
    })

    test('should include deleted when requested', async () => {
      const conv1 = new Conversation()
      const conv2 = new Conversation()
      conv2.delete()

      await repository.save(conv1)
      await repository.save(conv2)

      repository.linkConversationToUser(conv1.id, 'user-1')
      repository.linkConversationToUser(conv2.id, 'user-1')

      const count = await repository.countByUserId('user-1', true)
      expect(count).toBe(2)
    })
  })

  describe('saveAll', () => {
    test('should save all conversations', async () => {
      const conversations = [
        new Conversation(),
        new Conversation(),
        new Conversation(),
      ]

      await repository.saveAll(conversations)

      for (const conv of conversations) {
        expect(await repository.exists(conv.id)).toBe(true)
      }
    })
  })

  describe('clear', () => {
    test('should clear all conversations', async () => {
      await repository.save(new Conversation())
      await repository.save(new Conversation())

      await repository.clear()

      const files = await import('fs')
      // The _user_index.json file may still exist, filter it out
      const remaining = files.readdirSync(testDataDir).filter((f) => f.endsWith('.json') && f !== '_user_index.json')
      expect(remaining).toHaveLength(0)
    })

    test('should clear user index', async () => {
      const conv = new Conversation()
      await repository.save(conv)
      repository.linkConversationToUser(conv.id, 'user-1')

      await repository.clear()

      const userConversations = await repository.findByUserId('user-1')
      expect(userConversations).toHaveLength(0)
    })
  })

  describe('linkConversationToUser', () => {
    test('should link conversation to user', async () => {
      const conv = new Conversation()
      await repository.save(conv)

      repository.linkConversationToUser(conv.id, 'user-1')

      const conversations = await repository.findByUserId('user-1')
      expect(conversations).toHaveLength(1)
    })

    test('should add multiple conversations to same user', async () => {
      const conv1 = new Conversation()
      const conv2 = new Conversation()

      await repository.save(conv1)
      await repository.save(conv2)

      repository.linkConversationToUser(conv1.id, 'user-1')
      repository.linkConversationToUser(conv2.id, 'user-1')

      const conversations = await repository.findByUserId('user-1')
      expect(conversations).toHaveLength(2)
    })
  })

  describe('persistence', () => {
    test('should persist user index across instances', async () => {
      const conv = new Conversation()
      await repository.save(conv)
      repository.linkConversationToUser(conv.id, 'user-1')

      // Create new repository instance
      const newRepository = new JsonFileConversationRepository(testDataDir)

      const conversations = await newRepository.findByUserId('user-1')
      expect(conversations).toHaveLength(1)
    })

    test('should persist conversations across instances', async () => {
      const conversation = new Conversation({ provider: 'test', model: 'test-model' })
      await repository.save(conversation)

      // Create new repository instance
      const newRepository = new JsonFileConversationRepository(testDataDir)

      const found = await newRepository.findById(conversation.id)
      expect(found).not.toBeNull()
      expect(found?.provider).toBe('test')
    })
  })
})
