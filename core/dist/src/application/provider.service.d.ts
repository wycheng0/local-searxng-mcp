import type { IProviderService, ProviderConfig as DomainProviderConfig } from '../domain';
import { type ModelInfo } from './provider-query';
/**
 * 提供商信息
 */
export interface ProviderInfo {
    name: string;
    config: DomainProviderConfig;
    isAvailable: boolean;
}
/**
 * 模型信息
 */
export type { ModelInfo } from './provider-query';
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
export declare class ProviderService {
    private readonly registry;
    private readonly query;
    constructor();
    /**
     * 注册提供商
     */
    register(provider: IProviderService): void;
    /**
     * 注销提供商
     */
    unregister(name: string): void;
    /**
     * 获取提供商
     */
    get(name: string): IProviderService | undefined;
    /**
     * 获取所有提供商
     */
    getAll(): IProviderService[];
    /**
     * 获取所有提供商信息
     */
    getAllInfo(): Promise<ProviderInfo[]>;
    /**
     * 检查提供商健康状态
     */
    checkHealth(provider: IProviderService): Promise<boolean>;
    /**
     * 获取所有可用模型
     */
    getAllModels(): ModelInfo[];
    /**
     * 根据模型名查找提供商
     */
    findProviderForModel(model: string): IProviderService | undefined;
    /**
     * 获取推荐模型
     */
    getRecommendedModels(config?: {
        priorityOrder?: string[];
    }): ModelInfo[];
    /**
     * 检查模型是否支持视觉
     */
    supportsVision(provider: string, model: string): boolean;
    /**
     * 检查模型是否支持工具调用
     */
    supportsTools(provider: string, model: string): boolean;
}
//# sourceMappingURL=provider.service.d.ts.map