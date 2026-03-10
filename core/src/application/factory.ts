import type { IConversationRepository, IProviderService } from '../domain'
import { ChatService } from './chat.service'
import { ProviderService } from './provider.service'
import {
  ConversationQueryService,
  ConversationManagementService,
} from './conversation.service'

/**
 * 应用服务配置
 */
export interface ApplicationConfig {
  conversationRepository: IConversationRepository
  providers?: IProviderService[]
}

/**
 * 应用服务容器
 *
 * 统一管理和提供所有应用服务的访问。
 */
export class ApplicationContainer {
  private _chatService?: ChatService
  private _providerService?: ProviderService
  private _conversationQueryService?: ConversationQueryService
  private _conversationManagementService?: ConversationManagementService

  constructor(private config: ApplicationConfig) {
    // 初始化提供商服务
    this._providerService = new ProviderService()

    // 注册提供商
    if (config.providers) {
      for (const provider of config.providers) {
        this._providerService.register(provider)
      }
    }
  }

  /**
   * 获取聊天服务
   */
  get chatService(): ChatService {
    if (!this._chatService) {
      this._chatService = new ChatService(
        this.config.conversationRepository,
        (name: string) => this._providerService!.get(name)!,
      )
    }
    return this._chatService
  }

  /**
   * 获取提供商服务
   */
  get providerService(): ProviderService {
    return this._providerService!
  }

  /**
   * 获取对话查询服务
   */
  get conversationQueryService(): ConversationQueryService {
    if (!this._conversationQueryService) {
      this._conversationQueryService = new ConversationQueryService(
        this.config.conversationRepository,
      )
    }
    return this._conversationQueryService
  }

  /**
   * 获取对话管理服务
   */
  get conversationManagementService(): ConversationManagementService {
    if (!this._conversationManagementService) {
      this._conversationManagementService = new ConversationManagementService(
        this.config.conversationRepository,
      )
    }
    return this._conversationManagementService
  }

  /**
   * 注册提供商
   */
  registerProvider(provider: IProviderService): void {
    this._providerService?.register(provider)
  }

  /**
   * 注销提供商
   */
  unregisterProvider(name: string): void {
    this._providerService?.unregister(name)
  }
}

/**
 * 创建应用服务容器
 */
export function createApplication(config: ApplicationConfig): ApplicationContainer {
  return new ApplicationContainer(config)
}
