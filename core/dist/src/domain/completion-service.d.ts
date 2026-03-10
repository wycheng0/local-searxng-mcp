import type { Content } from './types';
import type { CompletionResult, StreamCallbacks, CompletionOptions } from './provider';
/**
 * 补全服务接口
 *
 * 定义模型补全能力，由基础设施层实现。
 * 用于处理消息补全请求。
 */
export interface ICompletionService {
    /**
     * 流式补全
     *
     * @param messages 消息列表
     * @param model 模型名称
     * @param callbacks 流式回调
     * @param options 补全选项
     * @returns 补全结果
     */
    streamComplete(messages: Array<{
        role: string;
        content: Content;
    }>, model: string, callbacks: StreamCallbacks, options?: CompletionOptions): Promise<CompletionResult>;
    /**
     * 非流式补全
     *
     * @param messages 消息列表
     * @param model 模型名称
     * @param options 补全选项
     * @returns 补全结果
     */
    complete(messages: Array<{
        role: string;
        content: Content;
    }>, model: string, options?: CompletionOptions): Promise<CompletionResult>;
}
//# sourceMappingURL=completion-service.d.ts.map