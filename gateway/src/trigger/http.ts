import { Elysia, t } from 'elysia'
import type { ApplicationContainer } from 'zeta-core'

/**
 * 创建 HTTP 触发器路由
 */
export function createHttpRoutes(app: ApplicationContainer) {
  return new Elysia({ prefix: '/api/v1' })
    // ============ 健康检查 ============
    .get('/health', () => ({
      status: 'ok',
      timestamp: new Date().toISOString(),
    }))

    // ============ 提供商管理 ============
    .get('/providers', async () => {
      const providers = await app.providerService.getAllInfo()
      return {
        providers: providers.map((p) => ({
          name: p.name,
          models: p.config.models,
          isAvailable: p.isAvailable,
        })),
      }
    })

    .get('/providers/models', () => {
      const models = app.providerService.getAllModels()
      return { models }
    })

    // ============ 对话管理 ============
    .post(
      '/conversations',
      async ({ body }) => {
        const conversation = await app.chatService.createConversation({
          provider: body.provider,
          model: body.model,
          systemPrompt: body.systemPrompt,
        })

        return {
          id: conversation.id,
          provider: conversation.provider,
          model: conversation.model,
          createdAt: conversation.createdAt.toISOString(),
        }
      },
      {
        body: t.Object({
          provider: t.Optional(t.String()),
          model: t.Optional(t.String()),
          systemPrompt: t.Optional(t.String()),
        }),
      }
    )

    .get(
      '/conversations/:id',
      async ({ params }) => {
        const history = await app.chatService.getConversationHistory(params.id)
        return history
      },
      {
        params: t.Object({
          id: t.String(),
        }),
      }
    )

    .delete(
      '/conversations/:id',
      async ({ params }) => {
        await app.chatService.deleteConversation(params.id)
        return { success: true }
      },
      {
        params: t.Object({
          id: t.String(),
        }),
      }
    )

    // ============ 聊天 ============
    .post(
      '/chat',
      async ({ body }) => {
        const result = await app.chatService.sendMessage({
          conversationId: body.conversationId,
          content: body.message,
          completionOptions: {
            temperature: body.temperature,
            maxTokens: body.maxTokens,
          },
        })

        return {
          conversationId: result.conversationId,
          messageId: result.messageId,
          content: result.content,
          toolCalls: result.toolCalls,
          usage: result.usage,
          finishReason: result.finishReason,
        }
      },
      {
        body: t.Object({
          conversationId: t.String(),
          message: t.String(),
          temperature: t.Optional(t.Number()),
          maxTokens: t.Optional(t.Number()),
        }),
      }
    )

    // ============ 流式聊天 (SSE) ============
    .post(
      '/chat/stream',
      async ({ body, set }) => {
        set.headers['Content-Type'] = 'text/event-stream'
        set.headers['Cache-Control'] = 'no-cache'
        set.headers['Connection'] = 'keep-alive'

        const stream = new ReadableStream({
          async start(controller) {
            const encoder = new TextEncoder()

            try {
              for await (const chunk of app.chatService.sendMessageGenerator({
                conversationId: body.conversationId,
                content: body.message,
              })) {
                const data = JSON.stringify({
                  type: chunk.type,
                  data: chunk.data,
                })
                controller.enqueue(encoder.encode(`data: ${data}\n\n`))
              }
              // 等待确保所有内容都已发送
              await new Promise((resolve) => setTimeout(resolve, 500))
              // 发送 done 事件表示流结束
              const doneData = JSON.stringify({
                type: 'done',
                data: {},
              })
              controller.enqueue(encoder.encode(`data: ${doneData}\n\n`))
            } catch (error) {
              const errorData = JSON.stringify({
                type: 'error',
                data: (error as Error).message,
              })
              controller.enqueue(encoder.encode(`data: ${errorData}\n\n`))
            } finally {
              controller.close()
            }
          },
        })

        return new Response(stream)
      },
      {
        body: t.Object({
          conversationId: t.String(),
          message: t.String(),
          temperature: t.Optional(t.Number()),
          maxTokens: t.Optional(t.Number()),
        }),
      }
    )

    // ============ 切换模型 ============
    .put(
      '/conversations/:id/model',
      async ({ params, body }) => {
        await app.chatService.switchModel(params.id, body.provider, body.model)
        return { success: true }
      },
      {
        params: t.Object({
          id: t.String(),
        }),
        body: t.Object({
          provider: t.String(),
          model: t.String(),
        }),
      }
    )
}
