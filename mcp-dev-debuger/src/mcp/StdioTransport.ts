import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { StdioConfig } from '../types/index.js';

export function createStdioTransport(config: StdioConfig): StdioClientTransport {
  return new StdioClientTransport({
    command: config.command,
    args: config.args || [],
    env: config.env as Record<string, string>,
    cwd: config.cwd
  });
}