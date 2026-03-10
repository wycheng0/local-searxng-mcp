"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProviderQueryService = void 0;
/**
 * 提供商查询服务
 *
 * 职责：查询提供商信息、获取可用模型、推荐模型
 * 遵循单一职责原则
 */
class ProviderQueryService {
    registry;
    constructor(registry) {
        this.registry = registry;
    }
    /**
     * 根据名称查找提供商
     */
    findByName(name) {
        return this.registry.get(name);
    }
    /**
     * 获取所有提供商
     */
    getAll() {
        return this.registry.getAll();
    }
    /**
     * 获取所有可用模型
     */
    getAllModels() {
        const models = [];
        for (const provider of this.registry.getAll()) {
            const config = provider.getConfig();
            for (const modelName of config.models) {
                models.push({
                    name: modelName,
                    provider: provider.name,
                    capabilities: provider.getModelCapabilities(modelName),
                });
            }
        }
        return models;
    }
    /**
     * 根据模型名查找提供商
     */
    findProviderForModel(model) {
        for (const provider of this.registry.getAll()) {
            if (provider.supportsModel(model)) {
                return provider;
            }
        }
        return undefined;
    }
    /**
     * 检查模型是否支持视觉
     */
    supportsVision(providerName, model) {
        const provider = this.registry.get(providerName);
        if (!provider)
            return false;
        return provider.getModelCapabilities(model).vision;
    }
    /**
     * 检查模型是否支持工具调用
     */
    supportsTools(providerName, model) {
        const provider = this.registry.get(providerName);
        if (!provider)
            return false;
        return provider.getModelCapabilities(model).tools;
    }
    /**
     * 获取推荐模型
     *
     * @param config - 可选配置
     * @param config.priorityOrder - 提供商优先级顺序
     */
    getRecommendedModels(config) {
        const recommendations = [];
        const seenModels = new Set();
        // 优先级顺序：使用配置值或默认值
        const priorityOrder = config?.priorityOrder ?? ['openai', 'deepseek', 'ollama'];
        for (const providerName of priorityOrder) {
            const provider = this.registry.get(providerName);
            if (!provider)
                continue;
            const config = provider.getConfig();
            for (const modelName of config.models) {
                if (seenModels.has(modelName))
                    continue;
                seenModels.add(modelName);
                recommendations.push({
                    name: modelName,
                    provider: providerName,
                    capabilities: provider.getModelCapabilities(modelName),
                });
            }
        }
        return recommendations;
    }
    /**
     * 检查提供商健康状态
     */
    async checkHealth(provider) {
        try {
            // 简单的健康检查：尝试获取配置
            provider.getConfig();
            return true;
        }
        catch {
            return false;
        }
    }
    /**
     * 获取所有提供商信息（包含健康状态）
     */
    async getAllInfo() {
        const infos = [];
        for (const provider of this.registry.getAll()) {
            const isAvailable = await this.checkHealth(provider);
            infos.push({
                name: provider.name,
                config: provider.getConfig(),
                isAvailable,
            });
        }
        return infos;
    }
}
exports.ProviderQueryService = ProviderQueryService;
//# sourceMappingURL=provider-query.js.map