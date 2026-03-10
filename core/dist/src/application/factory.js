"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ApplicationContainer = void 0;
exports.createApplication = createApplication;
const chat_service_1 = require("./chat.service");
const provider_service_1 = require("./provider.service");
const conversation_service_1 = require("./conversation.service");
/**
 * 应用服务容器
 *
 * 统一管理和提供所有应用服务的访问。
 */
class ApplicationContainer {
    config;
    _chatService;
    _providerService;
    _conversationQueryService;
    _conversationManagementService;
    constructor(config) {
        this.config = config;
        // 初始化提供商服务
        this._providerService = new provider_service_1.ProviderService();
        // 注册提供商
        if (config.providers) {
            for (const provider of config.providers) {
                this._providerService.register(provider);
            }
        }
    }
    /**
     * 获取聊天服务
     */
    get chatService() {
        if (!this._chatService) {
            this._chatService = new chat_service_1.ChatService(this.config.conversationRepository, (name) => this._providerService.get(name));
        }
        return this._chatService;
    }
    /**
     * 获取提供商服务
     */
    get providerService() {
        return this._providerService;
    }
    /**
     * 获取对话查询服务
     */
    get conversationQueryService() {
        if (!this._conversationQueryService) {
            this._conversationQueryService = new conversation_service_1.ConversationQueryService(this.config.conversationRepository);
        }
        return this._conversationQueryService;
    }
    /**
     * 获取对话管理服务
     */
    get conversationManagementService() {
        if (!this._conversationManagementService) {
            this._conversationManagementService = new conversation_service_1.ConversationManagementService(this.config.conversationRepository);
        }
        return this._conversationManagementService;
    }
    /**
     * 注册提供商
     */
    registerProvider(provider) {
        this._providerService?.register(provider);
    }
    /**
     * 注销提供商
     */
    unregisterProvider(name) {
        this._providerService?.unregister(name);
    }
}
exports.ApplicationContainer = ApplicationContainer;
/**
 * 创建应用服务容器
 */
function createApplication(config) {
    return new ApplicationContainer(config);
}
//# sourceMappingURL=factory.js.map