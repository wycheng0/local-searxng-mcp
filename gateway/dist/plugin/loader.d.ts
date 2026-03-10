/**
 * 插件加载器
 *
 * 扫描 plugins/ 目录下所有 xxx-provider 文件夹，动态导入并调用 init 函数
 */
import type { BaseProviderAdapter } from '../provider/base';
/** 插件加载器配置 */
export interface PluginLoaderOptions {
    /** 插件目录路径 */
    pluginDir: string;
    /** 是否启用调试日志 */
    debug?: boolean;
}
/** 插件初始化函数签名 */
export type PluginInitFunction = (container: unknown) => Promise<BaseProviderAdapter>;
/** 已加载的插件信息 */
export interface LoadedPlugin {
    /** 插件名称（目录名） */
    name: string;
    /** 插件实例 */
    adapter: BaseProviderAdapter;
}
/** 加载错误 */
export declare class PluginLoadError extends Error {
    readonly pluginName?: string | undefined;
    readonly cause?: Error | undefined;
    constructor(message: string, pluginName?: string | undefined, cause?: Error | undefined);
}
/**
 * 扫描并加载所有 provider 插件
 *
 * @param options 插件加载器配置
 * @param container 应用容器（用于初始化插件）
 * @returns 已加载的插件列表
 */
export declare function loadProviderPlugins(options: PluginLoaderOptions, container: unknown): Promise<LoadedPlugin[]>;
