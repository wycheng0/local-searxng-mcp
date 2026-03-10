/**
 * CLI 配置管理
 */
/**
 * CLI 配置结构
 */
export interface CliConfig {
    gateway: {
        baseUrl: string;
        timeout: number;
    };
    defaults: {
        provider: string;
        model: string;
        stream: boolean;
    };
    ui: {
        theme: 'dark' | 'light' | 'none';
        showTokens: boolean;
    };
}
/**
 * 默认配置
 */
export declare const DEFAULT_CONFIG: CliConfig;
/**
 * 配置管理器
 */
export declare class ConfigManager {
    private configDir;
    private configPath;
    private config;
    constructor();
    /**
     * 加载配置
     * 优先级：命令行 > 环境变量 > 配置文件 > 默认值
     */
    load(): CliConfig;
    /**
     * 从文件加载配置
     */
    private loadFromFile;
    /**
     * 从环境变量加载配置
     */
    private loadFromEnv;
    /**
     * 合并配置
     */
    private mergeConfig;
    /**
     * 保存配置到文件
     */
    save(config: Partial<CliConfig>): void;
    /**
     * 获取当前配置
     */
    getConfig(): CliConfig;
    /**
     * 获取配置文件路径
     */
    getConfigPath(): string;
    /**
     * 设置单个配置项
     */
    set(key: string, value: string): boolean;
    /**
     * 获取单个配置项
     */
    get(key: string): unknown;
}
