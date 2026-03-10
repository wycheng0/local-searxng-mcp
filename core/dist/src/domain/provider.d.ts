import type { TokenUsage, ProviderConfig, Tool, ToolCall } from './types';
import type { IProviderMeta } from './provider-meta';
import type { ICompletionService } from './completion-service';
/**
 * 补全结果
 */
export interface CompletionResult {
    content: string;
    toolCalls?: ToolCall[];
    usage: TokenUsage;
    finishReason: 'stop' | 'tool_calls' | 'length' | 'error';
}
/**
 * 流式补全回调
 */
export interface StreamCallbacks {
    /** 收到内容块 */
    onContent?: (delta: string) => void;
    /** 收到工具调用 */
    onToolCall?: (toolCall: ToolCall) => void;
    /** 发生错误 */
    onError?: (error: Error) => void;
    /** 完成时调用 */
    onComplete?: (usage: TokenUsage) => void;
}
/**
 * 提供商领域服务接口
 *
 * 定义模型提供商的能力，由基础设施层实现。
 * 这是一个端口（Port），具体的适配器（Adapter）实现此接口。
 *
 * @remarks
 * 为保持向后兼容，此接口继承 IProviderMeta 和 ICompletionService。
 * 新代码可以按需导入更细粒度的接口。
 */
export interface IProviderService extends IProviderMeta, ICompletionService {
}
/**
 * 补全选项
 */
export interface CompletionOptions {
    /** 温度参数 (0-2) */
    temperature?: number;
    /** 最大输出 token 数 */
    maxTokens?: number;
    /** 停止词 */
    stopSequences?: string[];
    /** 可用工具 */
    tools?: Tool[];
    /** 频率惩罚 (-2.0 到 2.0) */
    frequencyPenalty?: number;
    /** 存在惩罚 (-2.0 到 2.0) */
    presencePenalty?: number;
    /** 顶级概率 */
    topP?: number;
}
/**
 * 提供商工厂接口
 *
 * 用于创建提供商实例
 */
export interface IProviderFactory {
    /** 创建提供商实例 */
    create(name: string, config?: Partial<ProviderConfig>): IProviderService;
    /** 获取所有可用的提供商名称 */
    getAvailableProviders(): string[];
}
/**
 * Provider plugin initialization function
 * @param register - Function to register a provider
 */
export type ProviderPluginInit = (register: (provider: IProviderService) => void) => void | Promise<void>;
/**
 * Provider plugin manifest
 */
export interface ProviderPluginManifest {
    name: string;
    version?: string;
    init: ProviderPluginInit;
}
//# sourceMappingURL=provider.d.ts.map