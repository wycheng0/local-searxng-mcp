import { Client } from "@modelcontextprotocol/sdk/client/index.js";
export class MCPClient {
    client;
    transport;
    tools = [];
    constructor(transport) {
        this.transport = transport;
        this.client = new Client({ name: 'mcp-dev-debugger', version: '1.0.0' }, { capabilities: {} });
    }
    /**
     * 连接到 MCP 服务器
     */
    async connect() {
        await this.client.connect(this.transport);
        await this.refreshTools();
    }
    /**
     * 断开连接
     */
    async disconnect() {
        await this.client.close();
    }
    /**
     * 刷新可用工具列表
     */
    async refreshTools() {
        const response = await this.client.listTools();
        this.tools = response.tools.map((tool) => ({
            name: tool.name,
            description: tool.description,
            inputSchema: tool.inputSchema
        }));
        return this.tools;
    }
    /**
     * 获取可用工具列表
     */
    getTools() {
        return this.tools;
    }
    /**
     * 调用工具
     */
    async callTool(name, args) {
        const result = await this.client.callTool({
            name,
            arguments: args
        });
        return {
            content: result.content,
            isError: Boolean(result.isError),
            structuredContent: result.structuredContent
        };
    }
    /**
     * 获取特定工具的详细信息
     */
    getTool(name) {
        return this.tools.find(t => t.name === name);
    }
    /**
     * 检查工具是否存在
     */
    hasTool(name) {
        return this.tools.some(t => t.name === name);
    }
}
//# sourceMappingURL=MCPClient.js.map