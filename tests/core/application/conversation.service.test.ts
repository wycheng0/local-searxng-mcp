import { describe, test, expect, beforeEach } from 'bun:test'
import { InMemoryConversationRepository } from '../../../core/src/infrastructure/repository/in-memory'
import { Conversation } from '../../../core/src/domain/conversation'
import {
  ConversationQueryService,
  ConversationManagementService,
} from '../../../core/src/application/conversation.service'

describe('ConversationQueryService', () => {
  let queryService: ConversationQueryService
  let repository: InMemoryConversationRepository

  beforeEach(() => {
    repository = new InMemoryConversationRepository()
    queryService = new ConversationQueryService(repository)
  })

  describe('listByUser', () => {
    test('should return empty array for user with no conversations', async () => {
      const conversations = await queryService.listByUser('user-1')
      expect(conversations).toHaveLength(0)
    })

    test('should return conversations for user', async () => {
      const conv1 = new Conversation({ provider: 'openai', model: 'gpt-4' })
      const conv2 = new Conversation({ provider: 'deepseek', model: 'deepseek-chat' })

      await repository.save(conv1)
      await repository.save(conv2)

      repository._linkConversationToUser(conv1.id, 'user-1')
      repository._linkConversationToUser(conv2.id, 'user-1')

      const conversations = await queryService.listByUser('user-1')
      expect(conversations).toHaveLength(2)
    })

    test('should return correct summary fields', async () => {
      const conv = new Conversation({ provider: 'openai', model: 'gpt-4' })
      conv.addUserMessage('Hello')

      await repository.save(conv)
      repository._linkConversationToUser(conv.id, 'user-1')

      const summaries = await queryService.listByUser('user-1')

      expect(summaries[0].id).toBe(conv.id)
      expect(summaries[0].provider).toBe('openai')
      expect(summaries[0].model).toBe('gpt-4')
      expect(summaries[0].messageCount).toBe(1)
      expect(summaries[0].lastMessage).toBe('Hello')
      expect(summaries[0].isDeleted).toBe(false)
      expect(summaries[0].createdAt).toBeDefined()
      expect(summaries[0].updatedAt).toBeDefined()
    })

    test('should filter deleted conversations by default', async () => {
      const conv1 = new Conversation()
      const conv2 = new Conversation()
      conv2.delete()

      await repository.save(conv1)
      await repository.save(conv2)

      repository._linkConversationToUser(conv1.id, 'user-1')
      repository._linkConversationToUser(conv2.id, 'user-1')

      const conversations = await queryService.listByUser('user-1')
      expect(conversations).toHaveLength(1)
      expect(conversations[0].isDeleted).toBe(false)
    })

    test('should include deleted conversations when requested', async () => {
      const conv1 = new Conversation()
      const conv2 = new Conversation()
      conv2.delete()

      await repository.save(conv1)
      await repository.save(conv2)

      repository._linkConversationToUser(conv1.id, 'user-1')
      repository._linkConversationToUser(conv2.id, 'user-1')

      const conversations = await queryService.listByUser('user-1', { includeDeleted: true })
      expect(conversations).toHaveLength(2)
    })

    test('should support query options', async () => {
      for (let i = 0; i < 5; i++) {
        const conv = new Conversation()
        await repository.save(conv)
        repository._linkConversationToUser(conv.id, 'user-1')
      }

      const page1 = await queryService.listByUser('user-1', { limit: 2, offset: 0 })
      const page2 = await queryService.listByUser('user-1', { limit: 2, offset: 2 })

      expect(page1).toHaveLength(2)
      expect(page2).toHaveLength(2)
    })
  })

  describe('getById', () => {
    test('should return conversation by id', async () => {
      const conv = new Conversation()
      await repository.save(conv)

      const found = await queryService.getById(conv.id)

      expect(found).not.toBeNull()
      expect(found?.id).toBe(conv.id)
    })

    test('should return null for non-existent id', async () => {
      const found = await queryService.getById('non-existent')
      expect(found).toBeNull()
    })
  })

  describe('countByUser', () => {
    test('should return 0 for user with no conversations', async () => {
      const count = await queryService.countByUser('user-1')
      expect(count).toBe(0)
    })

    test('should return count of conversations', async () => {
      const conv1 = new Conversation()
      const conv2 = new Conversation()

      await repository.save(conv1)
      await repository.save(conv2)

      repository._linkConversationToUser(conv1.id, 'user-1')
      repository._linkConversationToUser(conv2.id, 'user-1')

      const count = await queryService.countByUser('user-1')
      expect(count).toBe(2)
    })

    test('should exclude deleted by default', async () => {
      const conv1 = new Conversation()
      const conv2 = new Conversation()
      conv2.delete()

      await repository.save(conv1)
      await repository.save(conv2)

      repository._linkConversationToUser(conv1.id, 'user-1')
      repository._linkConversationToUser(conv2.id, 'user-1')

      const count = await queryService.countByUser('user-1')
      expect(count).toBe(1)
    })

    test('should include deleted when requested', async () => {
      const conv1 = new Conversation()
      const conv2 = new Conversation()
      conv2.delete()

      await repository.save(conv1)
      await repository.save(conv2)

      repository._linkConversationToUser(conv1.id, 'user-1')
      repository._linkConversationToUser(conv2.id, 'user-1')

      const count = await queryService.countByUser('user-1', true)
      expect(count).toBe(2)
    })
  })

  describe('exists', () => {
    test('should return true for existing conversation', async () => {
      const conv = new Conversation()
      await repository.save(conv)

      expect(await queryService.exists(conv.id)).toBe(true)
    })

    test('should return false for non-existent conversation', async () => {
      expect(await queryService.exists('non-existent')).toBe(false)
    })
  })
})

describe('ConversationManagementService', () => {
  let managementService: ConversationManagementService
  let repository: InMemoryConversationRepository

  beforeEach(() => {
    repository = new InMemoryConversationRepository()
    managementService = new ConversationManagementService(repository)
  })

  describe('save', () => {
    test('should save conversation', async () => {
      const conv = new Conversation()
      await managementService.save(conv)

      expect(repository._size()).toBe(1)
    })
  })

  describe('saveAll', () => {
    test('should save all conversations', async () => {
      const conversations = [
        new Conversation(),
        new Conversation(),
        new Conversation(),
      ]

      await managementService.saveAll(conversations)

      expect(repository._size()).toBe(3)
    })
  })

  describe('deletePermanently', () => {
    test('should permanently delete conversation', async () => {
      const conv = new Conversation()
      await repository.save(conv)

      await managementService.deletePermanently(conv.id)

      expect(await repository.findById(conv.id)).toBeNull()
    })
  })

  describe('softDelete', () => {
    test('should soft delete conversation', async () => {
      const conv = new Conversation()
      await repository.save(conv)

      const deleted = await managementService.softDelete(conv.id)

      expect(deleted.isDeleted).toBe(true)
      const found = await repository.findById(conv.id)
      expect(found?.isDeleted).toBe(true)
    })

    test('should throw for non-existent conversation', async () => {
      expect(managementService.softDelete('non-existent')).rejects.toThrow(
        'Conversation not found',
      )
    })
  })

  describe('restore', () => {
    test('should restore deleted conversation', async () => {
      const conv = new Conversation()
      conv.delete()
      await repository.save(conv)

      const restored = await managementService.restore(conv.id)

      expect(restored.isDeleted).toBe(false)
      const found = await repository.findById(conv.id)
      expect(found?.isDeleted).toBe(false)
    })

    test('should throw for non-existent conversation', async () => {
      expect(managementService.restore('non-existent')).rejects.toThrow(
        'Conversation not found',
      )
    })
  })

  describe('clearUserConversations', () => {
    test('should clear all user conversations', async () => {
      const conv1 = new Conversation()
      const conv2 = new Conversation()
      const conv3 = new Conversation()

      await repository.save(conv1)
      await repository.save(conv2)
      await repository.save(conv3)

      repository._linkConversationToUser(conv1.id, 'user-1')
      repository._linkConversationToUser(conv2.id, 'user-1')
      repository._linkConversationToUser(conv3.id, 'user-2')

      await managementService.clearUserConversations('user-1')

      expect(await repository.findById(conv1.id)).toBeNull()
      expect(await repository.findById(conv2.id)).toBeNull()
      expect(await repository.findById(conv3.id)).not.toBeNull()
    })

    test('should include deleted conversations when clearing', async () => {
      const conv1 = new Conversation()
      const conv2 = new Conversation()
      conv2.delete()

      await repository.save(conv1)
      await repository.save(conv2)

      repository._linkConversationToUser(conv1.id, 'user-1')
      repository._linkConversationToUser(conv2.id, 'user-1')

      await managementService.clearUserConversations('user-1')

      expect(repository._size()).toBe(0)
    })
  })
})
