import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
export function createHTTPTransport(config) {
    const url = new URL(config.baseUrl);
    return new StreamableHTTPClientTransport(url, {
        requestInit: config.headers ? {
            headers: config.headers
        } : undefined
    });
}
//# sourceMappingURL=HTTPTransport.js.map