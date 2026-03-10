/**
 * SSE (Server-Sent Events) 流解析器
 */
/**
 * SSE 解析器 - 解析 SSE 格式的数据流
 */
export class SSEParser {
    buffer = '';
    /**
     * 解析 SSE 数据块
     */
    parse(chunk) {
        this.buffer += chunk;
        const lines = this.buffer.split('\n');
        // 保留最后一个不完整的行
        this.buffer = lines.pop() ?? '';
        const messages = [];
        let event;
        let data = '';
        for (const line of lines) {
            if (line.startsWith('event:')) {
                event = line.slice(6).trim();
            }
            else if (line.startsWith('data:')) {
                data += (data ? '\n' : '') + line.slice(5).trim();
            }
            else if (line === '') {
                // 空行表示消息结束
                if (data) {
                    messages.push({ event, data });
                }
                event = undefined;
                data = '';
            }
        }
        return messages;
    }
    /**
     * 重置解析器状态
     */
    reset() {
        this.buffer = '';
    }
}
