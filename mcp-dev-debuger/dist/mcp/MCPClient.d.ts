import { Transport } from "@modelcontextprotocol/sdk/shared/transport.js";
import { MCPTool, MCPResponse } from '../types/index.js';
export declare class MCPClient {
    private client;
    private transport;
    private tools;
    constructor(transport: Transport);
    /**
     * 连接到 MCP 服务器
     */
    connect(): Promise<void>;
    /**
     * 断开连接
     */
    disconnect(): Promise<void>;
    /**
     * 刷新可用工具列表
     */
    refreshTools(): Promise<MCPTool[]>;
    /**
     * 获取可用工具列表
     */
    getTools(): MCPTool[];
    /**
     * 调用工具
     */
    callTool(name: string, args: Record<string, any>): Promise<MCPResponse>;
    /**
     * 获取特定工具的详细信息
     */
    getTool(name: string): MCPTool | undefined;
    /**
     * 检查工具是否存在
     */
    hasTool(name: string): boolean;
}
//# sourceMappingURL=MCPClient.d.ts.map