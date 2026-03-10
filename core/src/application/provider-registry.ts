import type { IProviderService } from '../domain'

/**
 * 提供商注册表
 *
 * 职责：管理提供商的注册、注销和获取
 * 遵循单一职责原则
 */
export class ProviderRegistry {
  private providers: Map<string, IProviderService> = new Map()

  /**
   * 注册提供商
   */
  register(provider: IProviderService): void {
    this.providers.set(provider.name, provider)
  }

  /**
   * 注销提供商
   */
  unregister(name: string): void {
    this.providers.delete(name)
  }

  /**
   * 获取提供商
   */
  get(name: string): IProviderService | undefined {
    return this.providers.get(name)
  }

  /**
   * 获取所有提供商
   */
  getAll(): IProviderService[] {
    return Array.from(this.providers.values())
  }

  /**
   * 检查提供商是否存在
   */
  has(name: string): boolean {
    return this.providers.has(name)
  }

  /**
   * 清空所有提供商
   */
  clear(): void {
    this.providers.clear()
  }
}
