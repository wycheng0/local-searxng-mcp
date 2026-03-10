import type { ProviderConfig, ModelCapabilities } from './types';
/**
 * 提供商元信息接口
 *
 * 定义模型提供商的元数据能力，由基础设施层实现。
 * 用于模型发现和能力查询。
 */
export interface IProviderMeta {
    /** 提供商名称 */
    readonly name: string;
    /** 获取提供商配置 */
    getConfig(): ProviderConfig;
    /** 检查是否支持指定模型 */
    supportsModel(model: string): boolean;
    /** 获取模型能力 */
    getModelCapabilities(model: string): ModelCapabilities;
}
//# sourceMappingURL=provider-meta.d.ts.map