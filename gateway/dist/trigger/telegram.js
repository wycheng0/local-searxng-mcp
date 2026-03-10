"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createTelegramTrigger = void 0;
const elysia_1 = require("elysia");
/**
 * Telegram 触发器
 *
 * 处理 Telegram Bot Webhook 事件
 */
function createTelegramTrigger(app, config) {
    // 用户会话映射（chat_id -> conversation_id）
    const chatConversations = new Map();
    /**
     * 发送 Telegram 消息
     */
    async function sendTelegramMessage(chatId, text) {
        const url = `https://api.telegram.org/bot${config.bot_token}/sendMessage`;
        await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                chat_id: chatId,
                text: text,
                parse_mode: 'Markdown',
            }),
        });
    }
    return new elysia_1.Elysia({ prefix: '/telegram' })
        // Webhook 入口
        .post('/webhook', async ({ body }) => {
        const update = body;
        // 处理消息
        if (update.message?.text) {
            const chatId = update.message.chat.id;
            const userId = update.message.from?.id.toString() ?? 'unknown';
            const text = update.message.text;
            // 检查是否允许的聊天
            if (config.allowed_chat_ids && !config.allowed_chat_ids.includes(chatId)) {
                return { success: false, error: 'Unauthorized chat' };
            }
            // 处理命令
            if (text.startsWith('/')) {
                const command = text.split(' ')[0].toLowerCase();
                switch (command) {
                    case '/start':
                        await sendTelegramMessage(chatId, '你好！我是 Zeta AI 助手。发送消息即可开始对话。');
                        return { success: true };
                    case '/reset':
                        chatConversations.delete(userId);
                        await sendTelegramMessage(chatId, '对话已重置。');
                        return { success: true };
                    case '/help':
                        await sendTelegramMessage(chatId, `*可用命令：*
/start - 开始对话
/reset - 重置对话
/help - 显示帮助

直接发送消息即可与我对话。`);
                        return { success: true };
                    default:
                        await sendTelegramMessage(chatId, '未知命令。使用 /help 查看可用命令。');
                        return { success: true };
                }
            }
            // 获取或创建对话
            let conversationId = chatConversations.get(userId);
            if (!conversationId) {
                const conversation = await app.chatService.createConversation({
                    provider: 'deepseek',
                    model: 'deepseek-chat',
                    systemPrompt: '你是一个有帮助的 AI 助手。',
                });
                conversationId = conversation.id;
                chatConversations.set(userId, conversationId);
            }
            // 发送消息
            try {
                const result = await app.chatService.sendMessage({
                    conversationId,
                    content: text,
                });
                // 发送响应到 Telegram
                // Telegram 消息有 4096 字符限制
                const responseText = result.content.slice(0, 4000);
                await sendTelegramMessage(chatId, responseText);
                return { success: true };
            }
            catch (error) {
                console.error('Telegram message processing error:', error);
                await sendTelegramMessage(chatId, `处理消息时出错：${error.message}`);
                return { success: false, error: error.message };
            }
        }
        // 处理回调查询
        if (update.callback_query) {
            const callbackData = update.callback_query.data;
            // 可以在这里处理按钮回调
            console.log('Callback query:', callbackData);
            return { success: true };
        }
        return { success: true };
    }, {
        body: elysia_1.t.Any(),
    })
        // 设置 Webhook
        .post('/setWebhook', async () => {
        if (!config.webhook_url) {
            return { error: 'Webhook URL not configured' };
        }
        const url = `https://api.telegram.org/bot${config.bot_token}/setWebhook`;
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                url: config.webhook_url,
            }),
        });
        const result = await response.json();
        return result;
    })
        // 删除 Webhook
        .post('/deleteWebhook', async () => {
        const url = `https://api.telegram.org/bot${config.bot_token}/deleteWebhook`;
        const response = await fetch(url, { method: 'POST' });
        const result = await response.json();
        return result;
    })
        // 流式响应（内部使用）
        .post('/stream', async ({ body, set }) => {
        set.headers['Content-Type'] = 'text/event-stream';
        set.headers['Cache-Control'] = 'no-cache';
        set.headers['Connection'] = 'keep-alive';
        const { chatId, message } = body;
        const stream = new ReadableStream({
            async start(controller) {
                const encoder = new TextEncoder();
                try {
                    // 获取或创建对话
                    let conversationId = chatConversations.get(chatId);
                    if (!conversationId) {
                        const conversation = await app.chatService.createConversation({
                            provider: 'deepseek',
                            model: 'deepseek-chat',
                        });
                        conversationId = conversation.id;
                        chatConversations.set(chatId, conversationId);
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
            chatId: elysia_1.t.String(),
            message: elysia_1.t.String(),
        }),
    });
}
exports.createTelegramTrigger = createTelegramTrigger;
//# sourceMappingURL=telegram.js.map