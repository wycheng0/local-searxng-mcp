"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProviderService = void 0;
const provider_registry_1 = require("./provider-registry");
const provider_query_1 = require("./provider-query");
/**
 * 提供商应用服务 (Facade)
 *
 * 管理模型提供商的注册、查询、选择和健康检查。
 * 内部委托给 ProviderRegistry 和 ProviderQueryService 处理。
 *
 * 职责分离：
 * - ProviderRegistry: 提供商注册、注销、获取
 * - ProviderQueryService: 提供商查询、模型推荐
 * - ProviderService: Facade，组合上述服务，保持向后兼容
 */
class ProviderService {
    registry;
    query;
    constructor() {
        this.registry = new provider_registry_1.ProviderRegistry();
        this.query = new provider_query_1.ProviderQueryService(this.registry);
    }
    /**
     * 注册提供商
     */
    register(provider) {
        this.registry.register(provider);
    }
    /**
     * 注销提供商
     */
    unregister(name) {
        this.registry.unregister(name);
    }
    /**
     * 获取提供商
     */
    get(name) {
        return this.registry.get(name);
    }
    /**
     * 获取所有提供商
     */
    getAll() {
        return this.registry.getAll();
    }
    /**
     * 获取所有提供商信息
     */
    async getAllInfo() {
        return this.query.getAllInfo();
    }
    /**
     * 检查提供商健康状态
     */
    async checkHealth(provider) {
        return this.query.checkHealth(provider);
    }
    /**
     * 获取所有可用模型
     */
    getAllModels() {
        return this.query.getAllModels();
    }
    /**
     * 根据模型名查找提供商
     */
    findProviderForModel(model) {
        return this.query.findProviderForModel(model);
    }
    /**
     * 获取推荐模型
     */
    getRecommendedModels(config) {
        return this.query.getRecommendedModels(config);
    }
    /**
     * 检查模型是否支持视觉
     */
    supportsVision(provider, model) {
        return this.query.supportsVision(provider, model);
    }
    /**
     * 检查模型是否支持工具调用
     */
    supportsTools(provider, model) {
        return this.query.supportsTools(provider, model);
    }
}
exports.ProviderService = ProviderService;
//# sourceMappingURL=provider.service.js.map