"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.providerFactory = exports.ProviderFactory = void 0;
/**
 * 提供商工厂
 *
 * 通过插件系统注册和管理提供商实例
 */
class ProviderFactory {
    providers = new Map();
    /**
     * 注册提供商实例
     */
    register(provider) {
        this.providers.set(provider.name, provider);
    }
    /**
     * 获取已注册的提供商
     */
    get(name) {
        return this.providers.get(name);
    }
    /**
     * 获取所有已注册的提供商
     */
    getAll() {
        return Array.from(this.providers.values());
    }
    /**
     * 检查提供商是否已注册
     */
    has(name) {
        return this.providers.has(name);
    }
    /**
     * 清除所有已注册的提供商实例
     */
    clear() {
        this.providers.clear();
    }
}
exports.ProviderFactory = ProviderFactory;
/**
 * 默认提供商工厂实例
 */
exports.providerFactory = new ProviderFactory();
//# sourceMappingURL=factory.js.map