import { Elysia, t } from 'elysia'
import type { ApplicationContainer } from 'zeta-core'

/**
 * 飞书事件类型
 */
interface FeishuEvent {
  type: string
  uuid: string
  token: string
  created_at: number
  ts: number
  event: {
    type: string
    sender: {
      sender_id: {
        open_id: string
        union_id: string
        user_id: string
      }
      sender_type: string
      tenant_key: string
    }
    message?: {
      message_id: string
      root_id: string
      parent_id: string
      create_time: string
      chat_id: string
      message_type: string
      content: string
      mentions?: Array<{
        key: string
        id: {
          open_id: string
          union_id: string
          user_id: string
        }
        name: string
        tenant_key: string
      }>
    }
  }
}

/**
 * 飞书消息内容
 */
interface FeishuMessageContent {
  text?: string
  content?: string
}

/**
 * 飞书触发器配置
 */
export interface FeishuConfig {
  app_id: string
  app_secret: string
  verification_token: string
  encrypt_key?: string
}

/**
 * 飞书触发器
 *
 * 处理飞书机器人消息事件
 */
export function createFeishuTrigger(app: ApplicationContainer, config: FeishuConfig) {
  // 用户会话映射（open_id -> conversation_id）
  const userConversations = new Map<string, string>()

  return new Elysia({ prefix: '/feishu' })
    // URL 验证（首次配置时）
    .post(
      '/webhook',
      async ({ body }) => {
        const data = body as { type: string; challenge?: string; token?: string }

        // URL 验证
        if (data.type === 'url_verification') {
          if (data.token !== config.verification_token) {
            return { error: 'Invalid token' }
          }
          return { challenge: data.challenge }
        }

        return { success: true }
      },
      {
        body: t.Any(),
      },
    )

    // 事件回调
    .post(
      '/event',
      async ({ body }) => {
        const event = body as FeishuEvent

        // 验证 token
        if (event.token !== config.verification_token) {
          return { error: 'Invalid token' }
        }

        // 处理消息事件
        if (event.event.type === 'message') {
          const senderId = event.event.sender.sender_id.open_id
          const message = event.event.message

          if (message && message.message_type === 'text') {
            // 解析消息内容
            let content: FeishuMessageContent
            try {
              content = JSON.parse(message.content)
            } catch {
              return { error: 'Invalid message content' }
            }

            const text = content.text ?? content.content ?? ''
            if (!text.trim()) {
              return { success: true }
            }

            // 获取或创建对话
            let conversationId = userConversations.get(senderId)
            if (!conversationId) {
              const conversation = await app.chatService.createConversation({
                provider: 'deepseek',
                model: 'deepseek-chat',
                systemPrompt: '你是一个有帮助的助手。',
              })
              conversationId = conversation.id
              userConversations.set(senderId, conversationId)
            }

            // 发送消息并获取响应
            try {
              const result = await app.chatService.sendMessage({
                conversationId,
                content: text,
              })

              // 这里只返回结果，实际的飞书消息发送需要调用飞书 API
              // 可以通过回调或事件机制处理
              return {
                success: true,
                response: result.content,
                conversationId,
              }
            } catch (error) {
              console.error('Feishu message processing error:', error)
              return {
                success: false,
                error: (error as Error).message,
              }
            }
          }
        }

        return { success: true }
      },
      {
        body: t.Any(),
      },
    )

    // 流式响应（用于 SSE）
    .post(
      '/stream',
      async ({ body, set }) => {
        set.headers['Content-Type'] = 'text/event-stream'
        set.headers['Cache-Control'] = 'no-cache'
        set.headers['Connection'] = 'keep-alive'

        const { openId, message } = body as { openId: string; message: string }

        const stream = new ReadableStream({
          async start(controller) {
            const encoder = new TextEncoder()

            try {
              // 获取或创建对话
              let conversationId = userConversations.get(openId)
              if (!conversationId) {
                const conversation = await app.chatService.createConversation({
                  provider: 'deepseek',
                  model: 'deepseek-chat',
                })
                conversationId = conversation.id
                userConversations.set(openId, conversationId)
              }

              for await (const chunk of app.chatService.sendMessageGenerator({
                conversationId,
                content: message,
              })) {
                const data = JSON.stringify({
                  type: chunk.type,
                  data: chunk.data,
                })

                controller.enqueue(encoder.encode(`data: ${data}\n\n`))
              }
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
          openId: t.String(),
          message: t.String(),
        }),
      },
    )

    // 重置用户对话
    .post(
      '/reset',
      async ({ body }) => {
        const { openId } = body as { openId: string }
        userConversations.delete(openId)
        return { success: true }
      },
      {
        body: t.Object({
          openId: t.String(),
        }),
      },
    )
}
