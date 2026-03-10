import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { HttpConfig } from '../types/index.js';

export function createHTTPTransport(config: HttpConfig): StreamableHTTPClientTransport {
  const url = new URL(config.baseUrl);
  
  return new StreamableHTTPClientTransport(url, {
    requestInit: config.headers ? {
      headers: config.headers
    } : undefined
  });
}