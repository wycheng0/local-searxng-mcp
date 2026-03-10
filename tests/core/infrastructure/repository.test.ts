import { describe, test, expect, beforeEach } from 'bun:test'
import { InMemoryConversationRepository } from '../../../core/src/infrastructure/repository/in-memory'
import { Conversation } from '../../../core/src/domain/conversation'

describe('InMemoryConversationRepository', () => {
  let repository: InMemoryConversationRepository

  beforeEach(() => {
    repository = new InMemoryConversationRepository()
  })

  describe('save', () => {
    test('should save a conversation', async () => {
      const conversation = new Conversation()
      await repository.save(conversation)

      expect(repository._size()).toBe(1)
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
    test('should delete conversation', async () => {
      const conversation = new Conversation()
      await repository.save(conversation)

      await repository.delete(conversation.id)

      expect(await repository.findById(conversation.id)).toBeNull()
    })
  })

  describe('findByUserId', () => {
    test('should find conversations by user id', async () => {
      const conv1 = new Conversation()
      const conv2 = new Conversation()
      const conv3 = new Conversation()

      await repository.save(conv1)
      await repository.save(conv2)
      await repository.save(conv3)

      // Link conversations to user
      repository._linkConversationToUser(conv1.id, 'user-1')
      repository._linkConversationToUser(conv2.id, 'user-1')
      repository._linkConversationToUser(conv3.id, 'user-2')

      const user1Conversations = await repository.findByUserId('user-1')

      expect(user1Conversations).toHaveLength(2)
    })

    test('should filter deleted conversations', async () => {
      const conv1 = new Conversation()
      const conv2 = new Conversation()
      conv2.delete()

      await repository.save(conv1)
      await repository.save(conv2)

      repository._linkConversationToUser(conv1.id, 'user-1')
      repository._linkConversationToUser(conv2.id, 'user-1')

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
        repository._linkConversationToUser(conv.id, 'user-1')
      }

      const page1 = await repository.findByUserId('user-1', { limit: 2, offset: 0 })
      const page2 = await repository.findByUserId('user-1', { limit: 2, offset: 2 })

      expect(page1).toHaveLength(2)
      expect(page2).toHaveLength(2)
    })
  })

  describe('saveAll', () => {
    test('should save multiple conversations', async () => {
      const conversations = [new Conversation(), new Conversation(), new Conversation()]

      await repository.saveAll(conversations)

      expect(repository._size()).toBe(3)
    })
  })

  describe('clear', () => {
    test('should clear all conversations', async () => {
      await repository.save(new Conversation())
      await repository.save(new Conversation())

      await repository.clear()

      expect(repository._size()).toBe(0)
    })
  })

  describe('countByUserId', () => {
    test('should return 0 for user with no conversations', async () => {
      const count = await repository.countByUserId('user-1')
      expect(count).toBe(0)
    })

    test('should return count of conversations for user', async () => {
      const conv1 = new Conversation()
      const conv2 = new Conversation()

      await repository.save(conv1)
      await repository.save(conv2)

      repository._linkConversationToUser(conv1.id, 'user-1')
      repository._linkConversationToUser(conv2.id, 'user-1')

      const count = await repository.countByUserId('user-1')
      expect(count).toBe(2)
    })

    test('should exclude deleted conversations by default', async () => {
      const conv1 = new Conversation()
      const conv2 = new Conversation()
      conv2.delete()

      await repository.save(conv1)
      await repository.save(conv2)

      repository._linkConversationToUser(conv1.id, 'user-1')
      repository._linkConversationToUser(conv2.id, 'user-1')

      const count = await repository.countByUserId('user-1')
      expect(count).toBe(1)
    })

    test('should include deleted conversations when requested', async () => {
      const conv1 = new Conversation()
      const conv2 = new Conversation()
      conv2.delete()

      await repository.save(conv1)
      await repository.save(conv2)

      repository._linkConversationToUser(conv1.id, 'user-1')
      repository._linkConversationToUser(conv2.id, 'user-1')

      const count = await repository.countByUserId('user-1', true)
      expect(count).toBe(2)
    })
  })
})
