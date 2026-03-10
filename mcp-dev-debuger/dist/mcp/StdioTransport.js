import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
export function createStdioTransport(config) {
    return new StdioClientTransport({
        command: config.command,
        args: config.args || [],
        env: config.env,
        cwd: config.cwd
    });
}
//# sourceMappingURL=StdioTransport.js.map