import { type ApplicationContainer } from 'zeta-core';
/**
 * Gateway 配置
 */
export interface GatewayConfig {
    /** 数据存储类型 */
    storage: 'memory' | 'file';
    /** 文件存储路径（storage=file 时使用） */
    storagePath?: string;
    /** 插件目录 */
    pluginDir?: string;
    /** 是否启用插件调试日志 */
    debugPlugins?: boolean;
}
/**
 * 创建应用容器
 */
export declare function createAppContainer(config: GatewayConfig): Promise<ApplicationContainer>;
/**
 * 从环境变量创建配置
 */
export declare function createConfigFromEnv(): GatewayConfig;
