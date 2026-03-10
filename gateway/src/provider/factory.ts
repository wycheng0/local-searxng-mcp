import type { IProviderService } from 'zeta-core'

/**
 * 提供商工厂
 *
 * 通过插件系统注册和管理提供商实例
 */
export class ProviderFactory {
  private providers = new Map<string, IProviderService>()

  /**
   * 注册提供商实例
   */
  register(provider: IProviderService): void {
    this.providers.set(provider.name, provider)
  }

  /**
   * 获取已注册的提供商
   */
  get(name: string): IProviderService | undefined {
    return this.providers.get(name)
  }

  /**
   * 获取所有已注册的提供商
   */
  getAll(): IProviderService[] {
    return Array.from(this.providers.values())
  }

  /**
   * 检查提供商是否已注册
   */
  has(name: string): boolean {
    return this.providers.has(name)
  }

  /**
   * 清除所有已注册的提供商实例
   */
  clear(): void {
    this.providers.clear()
  }
}

/**
 * 默认提供商工厂实例
 */
export const providerFactory = new ProviderFactory()
