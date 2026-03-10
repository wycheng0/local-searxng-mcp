import type { IProviderService } from '../domain';
/**
 * 提供商注册表
 *
 * 职责：管理提供商的注册、注销和获取
 * 遵循单一职责原则
 */
export declare class ProviderRegistry {
    private providers;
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
     * 检查提供商是否存在
     */
    has(name: string): boolean;
    /**
     * 清空所有提供商
     */
    clear(): void;
}
//# sourceMappingURL=provider-registry.d.ts.map