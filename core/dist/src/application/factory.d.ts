import type { IConversationRepository, IProviderService } from '../domain';
import { ChatService } from './chat.service';
import { ProviderService } from './provider.service';
import { ConversationQueryService, ConversationManagementService } from './conversation.service';
/**
 * 应用服务配置
 */
export interface ApplicationConfig {
    conversationRepository: IConversationRepository;
    providers?: IProviderService[];
}
/**
 * 应用服务容器
 *
 * 统一管理和提供所有应用服务的访问。
 */
export declare class ApplicationContainer {
    private config;
    private _chatService?;
    private _providerService?;
    private _conversationQueryService?;
    private _conversationManagementService?;
    constructor(config: ApplicationConfig);
    /**
     * 获取聊天服务
     */
    get chatService(): ChatService;
    /**
     * 获取提供商服务
     */
    get providerService(): ProviderService;
    /**
     * 获取对话查询服务
     */
    get conversationQueryService(): ConversationQueryService;
    /**
     * 获取对话管理服务
     */
    get conversationManagementService(): ConversationManagementService;
    /**
     * 注册提供商
     */
    registerProvider(provider: IProviderService): void;
    /**
     * 注销提供商
     */
    unregisterProvider(name: string): void;
}
/**
 * 创建应用服务容器
 */
export declare function createApplication(config: ApplicationConfig): ApplicationContainer;
//# sourceMappingURL=factory.d.ts.map