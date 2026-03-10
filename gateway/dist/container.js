"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createConfigFromEnv = exports.createAppContainer = void 0;
const zeta_core_1 = require("zeta-core");
const plugin_1 = require("./plugin");
const factory_1 = require("./provider/factory");
const node_path_1 = require("node:path");
/**
 * 创建应用容器
 */
async function createAppContainer(config) {
    // 创建仓储
    const repository = config.storage === 'file'
        ? new zeta_core_1.JsonFileConversationRepository(config.storagePath)
        : new zeta_core_1.InMemoryConversationRepository();
    // 使用插件系统加载 Provider
    // 默认插件目录为项目根目录的 plugins
    const pluginDir = config.pluginDir ?? (0, node_path_1.join)(process.cwd(), 'plugins');
    // 创建 provider 注册回调
    const register = (provider) => {
        factory_1.providerFactory.register(provider);
    };
    // 加载插件
    await (0, plugin_1.loadProviderPlugins)({
        pluginDir,
        debug: config.debugPlugins ?? false,
    }, { config, register });
    // 从 factory 获取所有已注册的 providers
    const providers = factory_1.providerFactory.getAll();
    // 创建应用容器
    return (0, zeta_core_1.createApplication)({
        conversationRepository: repository,
        providers,
    });
}
exports.createAppContainer = createAppContainer;
/**
 * 从环境变量创建配置
 */
function createConfigFromEnv() {
    return {
        storage: process.env.STORAGE_TYPE ?? 'memory',
        storagePath: process.env.STORAGE_PATH ?? './data/conversations',
        pluginDir: process.env.PLUGIN_DIR,
        debugPlugins: process.env.DEBUG_PLUGINS === 'true',
    };
}
exports.createConfigFromEnv = createConfigFromEnv;
//# sourceMappingURL=container.js.map