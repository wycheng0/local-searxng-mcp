"use strict";
/**
 * 插件加载器
 *
 * 扫描 plugins/ 目录下所有 xxx-provider 文件夹，动态导入并调用 init 函数
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadProviderPlugins = exports.PluginLoadError = void 0;
const promises_1 = require("node:fs/promises");
const node_path_1 = require("node:path");
const node_url_1 = require("node:url");
/** 加载错误 */
class PluginLoadError extends Error {
    pluginName;
    cause;
    constructor(message, pluginName, cause) {
        super(message);
        this.pluginName = pluginName;
        this.cause = cause;
        this.name = 'PluginLoadError';
    }
}
exports.PluginLoadError = PluginLoadError;
/**
 * 判断目录名是否符合 provider 插件命名规范
 * 必须以 -provider 结尾
 */
function isProviderDirectory(name) {
    return name.endsWith('-provider');
}
/**
 * 扫描并加载所有 provider 插件
 *
 * @param options 插件加载器配置
 * @param container 应用容器（用于初始化插件）
 * @returns 已加载的插件列表
 */
async function loadProviderPlugins(options, container) {
    const { pluginDir, debug = false } = options;
    if (debug) {
        console.log(`[PluginLoader] Scanning directory: ${pluginDir}`);
    }
    const plugins = [];
    try {
        // 读取插件目录
        const entries = await (0, promises_1.readdir)(pluginDir, { withFileTypes: true });
        for (const entry of entries) {
            // 只处理目录，且目录名必须以 -provider 结尾
            if (!entry.isDirectory() || !isProviderDirectory(entry.name)) {
                continue;
            }
            const pluginName = entry.name;
            const pluginPath = (0, node_path_1.join)(pluginDir, pluginName, 'index.ts');
            // 检查 index.ts 是否存在
            try {
                await (0, promises_1.stat)(pluginPath);
            }
            catch {
                if (debug) {
                    console.log(`[PluginLoader] Skipping ${pluginName}: no index.ts found`);
                }
                continue;
            }
            if (debug) {
                console.log(`[PluginLoader] Loading plugin: ${pluginName}`);
            }
            try {
                // 动态导入插件
                // 使用 pathToFileURL 确保 Bun 能正确加载本地模块
                const pluginFileUrl = (0, node_url_1.pathToFileURL)((0, node_path_1.resolve)(pluginPath)).href;
                const module = await import(pluginFileUrl);
                // 检查是否有 init 函数
                if (typeof module.init !== 'function') {
                    throw new PluginLoadError(`Plugin ${pluginName} does not export an init function`, pluginName);
                }
                // 调用 init 函数并获取 adapter
                // 支持两种签名：
                // 1. init(container) -> 返回 adapter（推荐的新方式）
                // 2. init(register) -> 通过 register 回调注册 provider（旧方式）
                const initFn = module.init;
                const containerObj = container;
                // 检查是否期望 register 回调（旧 API）
                if (typeof containerObj.register === 'function') {
                    // 旧 API 已不再支持，抛出错误提示开发者迁移到新 API
                    throw new PluginLoadError(`Plugin ${pluginName} uses deprecated init(register) API. Please update to init(container) -> Promise<BaseProviderAdapter>`, pluginName);
                }
                else {
                    // 新 API: init(container) -> 返回 adapter
                    const adapter = await initFn(containerObj);
                    plugins.push({
                        name: pluginName,
                        adapter,
                    });
                }
                if (debug) {
                    console.log(`[PluginLoader] Successfully loaded plugin: ${pluginName}`);
                }
            }
            catch (error) {
                if (error instanceof PluginLoadError) {
                    throw error;
                }
                const cause = error instanceof Error ? error : new Error(String(error));
                throw new PluginLoadError(`Failed to load plugin ${pluginName}`, pluginName, cause);
            }
        }
        if (debug) {
            console.log(`[PluginLoader] Loaded ${plugins.length} plugin(s)`);
        }
    }
    catch (error) {
        // 如果是 PluginLoadError，直接抛出
        if (error instanceof PluginLoadError) {
            throw error;
        }
        const cause = error instanceof Error ? error : new Error(String(error));
        throw new PluginLoadError(`Failed to scan plugin directory: ${pluginDir}`, undefined, cause);
    }
    return plugins;
}
exports.loadProviderPlugins = loadProviderPlugins;
//# sourceMappingURL=loader.js.map