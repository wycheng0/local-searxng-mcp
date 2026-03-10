import type { IProviderService, ProviderConfig as DomainProviderConfig, ModelCapabilities } from '../domain'
import { ProviderRegistry } from './provider-registry'
import { ProviderQueryService, type ModelInfo } from './provider-query'

/**
 * 提供商信息
 */
export interface ProviderInfo {
  name: string
  config: DomainProviderConfig
  isAvailable: boolean
}

/**
 * 模型信息
 */
export type { ModelInfo } from './provider-query'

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
export class ProviderService {
  private readonly registry: ProviderRegistry
  private readonly query: ProviderQueryService

  constructor() {
    this.registry = new ProviderRegistry()
    this.query = new ProviderQueryService(this.registry)
  }

  /**
   * 注册提供商
   */
  register(provider: IProviderService): void {
    this.registry.register(provider)
  }

  /**
   * 注销提供商
   */
  unregister(name: string): void {
    this.registry.unregister(name)
  }

  /**
   * 获取提供商
   */
  get(name: string): IProviderService | undefined {
    return this.registry.get(name)
  }

  /**
   * 获取所有提供商
   */
  getAll(): IProviderService[] {
    return this.registry.getAll()
  }

  /**
   * 获取所有提供商信息
   */
  async getAllInfo(): Promise<ProviderInfo[]> {
    return this.query.getAllInfo()
  }

  /**
   * 检查提供商健康状态
   */
  async checkHealth(provider: IProviderService): Promise<boolean> {
    return this.query.checkHealth(provider)
  }

  /**
   * 获取所有可用模型
   */
  getAllModels(): ModelInfo[] {
    return this.query.getAllModels()
  }

  /**
   * 根据模型名查找提供商
   */
  findProviderForModel(model: string): IProviderService | undefined {
    return this.query.findProviderForModel(model)
  }

  /**
   * 获取推荐模型
   */
  getRecommendedModels(config?: { priorityOrder?: string[] }): ModelInfo[] {
    return this.query.getRecommendedModels(config)
  }

  /**
   * 检查模型是否支持视觉
   */
  supportsVision(provider: string, model: string): boolean {
    return this.query.supportsVision(provider, model)
  }

  /**
   * 检查模型是否支持工具调用
   */
  supportsTools(provider: string, model: string): boolean {
    return this.query.supportsTools(provider, model)
  }
}
