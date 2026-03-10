/**
 * 输入处理器
 */
/**
 * 输入处理器
 */
export declare class InputHandler {
    private rl;
    /**
     * 初始化 readline
     */
    private getRL;
    /**
     * 读取一行输入
     */
    readLine(prompt: string): Promise<string>;
    /**
     * 读取多行输入（以空行结束）
     */
    readMultiline(prompt: string): Promise<string>;
    /**
     * 关闭 readline
     */
    close(): void;
}
/**
 * 创建输入处理器
 */
export declare function createInputHandler(): InputHandler;
