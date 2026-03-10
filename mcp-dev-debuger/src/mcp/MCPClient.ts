import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { Transport } from "@modelcontextprotocol/sdk/shared/transport.js";
import { MCPTool, MCPResponse } from '../types/index.js';

export class MCPClient {
  private client: Client;
  private transport: Transport;
  private tools: MCPTool[] = [];

  constructor(transport: Transport) {
    this.transport = transport;
    this.client = new Client(
      { name: 'mcp-dev-debugger', version: '1.0.0' },
      { capabilities: {} }
    );
  }

  /**
   * 连接到 MCP 服务器
   */
  async connect(): Promise<void> {
    await this.client.connect(this.transport);
    await this.refreshTools();
  }

  /**
   * 断开连接
   */
  async disconnect(): Promise<void> {
    await this.client.close();
  }

  /**
   * 刷新可用工具列表
   */
  async refreshTools(): Promise<MCPTool[]> {
    const response = await this.client.listTools();
    this.tools = response.tools.map((tool: any) => ({
      name: tool.name,
      description: tool.description,
      inputSchema: tool.inputSchema
    }));
    return this.tools;
  }

  /**
   * 获取可用工具列表
   */
  getTools(): MCPTool[] {
    return this.tools;
  }

  /**
   * 调用工具
   */
  async callTool(name: string, args: Record<string, any>): Promise<MCPResponse> {
    const result = await this.client.callTool({
      name,
      arguments: args
    });

    return {
      content: result.content as Array<{ type: string; text?: string }>,
      isError: Boolean(result.isError),
      structuredContent: (result as any).structuredContent
    };
  }

  /**
   * 获取特定工具的详细信息
   */
  getTool(name: string): MCPTool | undefined {
    return this.tools.find(t => t.name === name);
  }

  /**
   * 检查工具是否存在
   */
  hasTool(name: string): boolean {
    return this.tools.some(t => t.name === name);
  }
}