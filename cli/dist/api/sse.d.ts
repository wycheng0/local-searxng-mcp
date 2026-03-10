/**
 * SSE (Server-Sent Events) 流解析器
 */
export interface SSEMessage {
    event?: string;
    data: string;
}
/**
 * SSE 解析器 - 解析 SSE 格式的数据流
 */
export declare class SSEParser {
    private buffer;
    /**
     * 解析 SSE 数据块
     */
    parse(chunk: string): SSEMessage[];
    /**
     * 重置解析器状态
     */
    reset(): void;
}
