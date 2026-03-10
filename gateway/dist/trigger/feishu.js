"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createFeishuTrigger = void 0;
const elysia_1 = require("elysia");
/**
 * 飞书触发器
 *
 * 处理飞书机器人消息事件
 */
function createFeishuTrigger(app, config) {
    // 用户会话映射（open_id -> conversation_id）
    const userConversations = new Map();
    return new elysia_1.Elysia({ prefix: '/feishu' })
        // URL 验证（首次配置时）
        .post('/webhook', async ({ body }) => {
        const data = body;
        // URL 验证
        if (data.type === 'url_verification') {
            if (data.token !== config.verification_token) {
                return { error: 'Invalid token' };
            }
            return { challenge: data.challenge };
        }
        return { success: true };
    }, {
        body: elysia_1.t.Any(),
    })
        // 事件回调
        .post('/event', async ({ body }) => {
        const event = body;
        // 验证 token
        if (event.token !== config.verification_token) {
            return { error: 'Invalid token' };
        }
        // 处理消息事件
        if (event.event.type === 'message') {
            const senderId = event.event.sender.sender_id.open_id;
            const message = event.event.message;
            if (message && message.message_type === 'text') {
                // 解析消息内容
                let content;
                try {
                    content = JSON.parse(message.content);
                }
                catch {
                    return { error: 'Invalid message content' };
                }
                const text = content.text ?? content.content ?? '';
                if (!text.trim()) {
                    return { success: true };
                }
                // 获取或创建对话
                let conversationId = userConversations.get(senderId);
                if (!conversationId) {
                    const conversation = await app.chatService.createConversation({
                        provider: 'deepseek',
                        model: 'deepseek-chat',
                        systemPrompt: '你是一个有帮助的助手。',
                    });
                    conversationId = conversation.id;
                    userConversations.set(senderId, conversationId);
                }
                // 发送消息并获取响应
                try {
                    const result = await app.chatService.sendMessage({
                        conversationId,
                        content: text,
                    });
                    // 这里只返回结果，实际的飞书消息发送需要调用飞书 API
                    // 可以通过回调或事件机制处理
                    return {
                        success: true,
                        response: result.content,
                        conversationId,
                    };
                }
                catch (error) {
                    console.error('Feishu message processing error:', error);
                    return {
                        success: false,
                        error: error.message,
                    };
                }
            }
        }
        return { success: true };
    }, {
        body: elysia_1.t.Any(),
    })
        // 流式响应（用于 SSE）
        .post('/stream', async ({ body, set }) => {
        set.headers['Content-Type'] = 'text/event-stream';
        set.headers['Cache-Control'] = 'no-cache';
        set.headers['Connection'] = 'keep-alive';
        const { openId, message } = body;
        const stream = new ReadableStream({
            async start(controller) {
                const encoder = new TextEncoder();
                try {
                    // 获取或创建对话
                    let conversationId = userConversations.get(openId);
                    if (!conversationId) {
                        const conversation = await app.chatService.createConversation({
                            provider: 'deepseek',
                            model: 'deepseek-chat',
                        });
                        conversationId = conversation.id;
                        userConversations.set(openId, conversationId);
                    }
                    for await (const chunk of app.chatService.sendMessageGenerator({
                        conversationId,
                        content: message,
                    })) {
                        const data = JSON.stringify({
                            type: chunk.type,
                            data: chunk.data,
                        });
                        controller.enqueue(encoder.encode(`data: ${data}\n\n`));
                    }
                }
                catch (error) {
                    const errorData = JSON.stringify({
                        type: 'error',
                        data: error.message,
                    });
                    controller.enqueue(encoder.encode(`data: ${errorData}\n\n`));
                }
                finally {
                    controller.close();
                }
            },
        });
        return new Response(stream);
    }, {
        body: elysia_1.t.Object({
            openId: elysia_1.t.String(),
            message: elysia_1.t.String(),
        }),
    })
        // 重置用户对话
        .post('/reset', async ({ body }) => {
        const { openId } = body;
        userConversations.delete(openId);
        return { success: true };
    }, {
        body: elysia_1.t.Object({
            openId: elysia_1.t.String(),
        }),
    });
}
exports.createFeishuTrigger = createFeishuTrigger;
//# sourceMappingURL=feishu.js.map