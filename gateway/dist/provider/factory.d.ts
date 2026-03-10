import type { IProviderService } from 'zeta-core';
/**
 * 提供商工厂
 *
 * 通过插件系统注册和管理提供商实例
 */
export declare class ProviderFactory {
    private providers;
    /**
     * 注册提供商实例
     */
    register(provider: IProviderService): void;
    /**
     * 获取已注册的提供商
     */
    get(name: string): IProviderService | undefined;
    /**
     * 获取所有已注册的提供商
     */
    getAll(): IProviderService[];
    /**
     * 检查提供商是否已注册
     */
    has(name: string): boolean;
    /**
     * 清除所有已注册的提供商实例
     */
    clear(): void;
}
/**
 * 默认提供商工厂实例
 */
export declare const providerFactory: ProviderFactory;
