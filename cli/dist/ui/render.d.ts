/**
 * 消息渲染器
 */
import type { Theme } from './theme';
import type { SpinnerController } from './spinner';
import type { SessionState } from '../types';
import type { Command } from 'commander';
/**
 * 流式渲染器 - 用于流式输出
 */
export declare class StreamRenderer {
    private theme;
    private buffer;
    private started;
    constructor(theme: Theme);
    /**
     * 写入内容块
     */
    write(delta: string): void;
    /**
     * 完成渲染
     */
    end(): void;
    /**
     * 重置
     */
    reset(): void;
    /**
     * 获取已渲染内容
     */
    getContent(): string;
}
/**
 * UI 组件集合
 */
export interface UIComponents {
    renderUserMessage(content: string): void;
    renderAssistantMessage(content: string, streaming?: boolean): void;
    renderSystemMessage(content: string): void;
    renderError(error: Error | string): void;
    renderSuccess(message: string): void;
    renderWarning(message: string): void;
    renderInfo(message: string): void;
    createStreamRenderer(): StreamRenderer;
    renderSpinner(message: string): SpinnerController;
    renderWelcome(): void;
    renderHelp(commands: Command[]): void;
    renderConversationInfo(session: SessionState): void;
    renderDivider(): void;
    newLine(): void;
}
/**
 * 创建 UI 组件
 */
export declare function createUIComponents(theme: Theme, createSpinner: (message: string) => SpinnerController): UIComponents;
