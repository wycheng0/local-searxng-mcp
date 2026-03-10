"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProviderRegistry = void 0;
/**
 * 提供商注册表
 *
 * 职责：管理提供商的注册、注销和获取
 * 遵循单一职责原则
 */
class ProviderRegistry {
    providers = new Map();
    /**
     * 注册提供商
     */
    register(provider) {
        this.providers.set(provider.name, provider);
    }
    /**
     * 注销提供商
     */
    unregister(name) {
        this.providers.delete(name);
    }
    /**
     * 获取提供商
     */
    get(name) {
        return this.providers.get(name);
    }
    /**
     * 获取所有提供商
     */
    getAll() {
        return Array.from(this.providers.values());
    }
    /**
     * 检查提供商是否存在
     */
    has(name) {
        return this.providers.has(name);
    }
    /**
     * 清空所有提供商
     */
    clear() {
        this.providers.clear();
    }
}
exports.ProviderRegistry = ProviderRegistry;
//# sourceMappingURL=provider-registry.js.map