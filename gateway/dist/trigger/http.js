"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createHttpRoutes = void 0;
const elysia_1 = require("elysia");
/**
 * 创建 HTTP 触发器路由
 */
function createHttpRoutes(app) {
    return new elysia_1.Elysia({ prefix: '/api/v1' })
        // ============ 健康检查 ============
        .get('/health', () => ({
        status: 'ok',
        timestamp: new Date().toISOString(),
    }))
        // ============ 提供商管理 ============
        .get('/providers', async () => {
        const providers = await app.providerService.getAllInfo();
        return {
            providers: providers.map((p) => ({
                name: p.name,
                models: p.config.models,
                isAvailable: p.isAvailable,
            })),
        };
    })
        .get('/providers/models', () => {
        const models = app.providerService.getAllModels();
        return { models };
    })
        // ============ 对话管理 ============
        .post('/conversations', async ({ body }) => {
        const conversation = await app.chatService.createConversation({
            provider: body.provider,
            model: body.model,
            systemPrompt: body.systemPrompt,
        });
        return {
            id: conversation.id,
            provider: conversation.provider,
            model: conversation.model,
            createdAt: conversation.createdAt.toISOString(),
        };
    }, {
        body: elysia_1.t.Object({
            provider: elysia_1.t.Optional(elysia_1.t.String()),
            model: elysia_1.t.Optional(elysia_1.t.String()),
            systemPrompt: elysia_1.t.Optional(elysia_1.t.String()),
        }),
    })
        .get('/conversations/:id', async ({ params }) => {
        const history = await app.chatService.getConversationHistory(params.id);
        return history;
    }, {
        params: elysia_1.t.Object({
            id: elysia_1.t.String(),
        }),
    })
        .delete('/conversations/:id', async ({ params }) => {
        await app.chatService.deleteConversation(params.id);
        return { success: true };
    }, {
        params: elysia_1.t.Object({
            id: elysia_1.t.String(),
        }),
    })
        // ============ 聊天 ============
        .post('/chat', async ({ body }) => {
        const result = await app.chatService.sendMessage({
            conversationId: body.conversationId,
            content: body.message,
            completionOptions: {
                temperature: body.temperature,
                maxTokens: body.maxTokens,
            },
        });
        return {
            conversationId: result.conversationId,
            messageId: result.messageId,
            content: result.content,
            toolCalls: result.toolCalls,
            usage: result.usage,
            finishReason: result.finishReason,
        };
    }, {
        body: elysia_1.t.Object({
            conversationId: elysia_1.t.String(),
            message: elysia_1.t.String(),
            temperature: elysia_1.t.Optional(elysia_1.t.Number()),
            maxTokens: elysia_1.t.Optional(elysia_1.t.Number()),
        }),
    })
        // ============ 流式聊天 (SSE) ============
        .post('/chat/stream', async ({ body, set }) => {
        set.headers['Content-Type'] = 'text/event-stream';
        set.headers['Cache-Control'] = 'no-cache';
        set.headers['Connection'] = 'keep-alive';
        const stream = new ReadableStream({
            async start(controller) {
                const encoder = new TextEncoder();
                try {
                    for await (const chunk of app.chatService.sendMessageGenerator({
                        conversationId: body.conversationId,
                        content: body.message,
                    })) {
                        const data = JSON.stringify({
                            type: chunk.type,
                            data: chunk.data,
                        });
                        controller.enqueue(encoder.encode(`data: ${data}\n\n`));
                    }
                    // 等待确保所有内容都已发送
                    await new Promise((resolve) => setTimeout(resolve, 500));
                    // 发送 done 事件表示流结束
                    const doneData = JSON.stringify({
                        type: 'done',
                        data: {},
                    });
                    controller.enqueue(encoder.encode(`data: ${doneData}\n\n`));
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
            conversationId: elysia_1.t.String(),
            message: elysia_1.t.String(),
            temperature: elysia_1.t.Optional(elysia_1.t.Number()),
            maxTokens: elysia_1.t.Optional(elysia_1.t.Number()),
        }),
    })
        // ============ 切换模型 ============
        .put('/conversations/:id/model', async ({ params, body }) => {
        await app.chatService.switchModel(params.id, body.provider, body.model);
        return { success: true };
    }, {
        params: elysia_1.t.Object({
            id: elysia_1.t.String(),
        }),
        body: elysia_1.t.Object({
            provider: elysia_1.t.String(),
            model: elysia_1.t.String(),
        }),
    });
}
exports.createHttpRoutes = createHttpRoutes;
//# sourceMappingURL=http.js.map