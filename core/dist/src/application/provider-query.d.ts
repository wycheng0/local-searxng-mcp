import type { IProviderService, ProviderConfig, ModelCapabilities } from '../domain';
import type { ProviderRegistry } from './provider-registry';
/**
 * 模型信息
 */
export interface ModelInfo {
    name: string;
    provider: string;
    capabilities: ModelCapabilities;
}
/**
 * 提供商查询服务
 *
 * 职责：查询提供商信息、获取可用模型、推荐模型
 * 遵循单一职责原则
 */
export declare class ProviderQueryService {
    private registry;
    constructor(registry: ProviderRegistry);
    /**
     * 根据名称查找提供商
     */
    findByName(name: string): IProviderService | undefined;
    /**
     * 获取所有提供商
     */
    getAll(): IProviderService[];
    /**
     * 获取所有可用模型
     */
    getAllModels(): ModelInfo[];
    /**
     * 根据模型名查找提供商
     */
    findProviderForModel(model: string): IProviderService | undefined;
    /**
     * 检查模型是否支持视觉
     */
    supportsVision(providerName: string, model: string): boolean;
    /**
     * 检查模型是否支持工具调用
     */
    supportsTools(providerName: string, model: string): boolean;
    /**
     * 获取推荐模型
     *
     * @param config - 可选配置
     * @param config.priorityOrder - 提供商优先级顺序
     */
    getRecommendedModels(config?: {
        priorityOrder?: string[];
    }): ModelInfo[];
    /**
     * 检查提供商健康状态
     */
    checkHealth(provider: IProviderService): Promise<boolean>;
    /**
     * 获取所有提供商信息（包含健康状态）
     */
    getAllInfo(): Promise<Array<{
        name: string;
        config: ProviderConfig;
        isAvailable: boolean;
    }>>;
}
//# sourceMappingURL=provider-query.d.ts.map