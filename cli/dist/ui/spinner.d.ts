/**
 * 加载动画组件
 */
import type { Theme } from './theme';
export interface SpinnerController {
    update(message: string): void;
    stop(): void;
    succeed(message?: string): void;
    fail(message?: string): void;
}
/**
 * Spinner 加载动画
 */
export declare class Spinner implements SpinnerController {
    private ora;
    private theme;
    constructor(theme: Theme);
    /**
     * 启动 spinner
     */
    start(message: string): SpinnerController;
    /**
     * 更新消息
     */
    update(message: string): void;
    /**
     * 停止 spinner
     */
    stop(): void;
    /**
     * 成功停止
     */
    succeed(message?: string): void;
    /**
     * 失败停止
     */
    fail(message?: string): void;
}
/**
 * 创建 spinner 实例
 */
export declare function createSpinner(theme: Theme): Spinner;
