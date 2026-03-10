import { Elysia } from 'elysia'
import { createAppContainer, createConfigFromEnv } from './container'
import { createHttpRoutes } from './trigger/http'
import { createFeishuTrigger } from './trigger/feishu'
import { createTelegramTrigger } from './trigger/telegram'

// ============ 配置 ============

const config = createConfigFromEnv()
const appContainer = await createAppContainer(config)

// ============ 创建服务 ============

const app = new Elysia()
  // HTTP API
  .use(createHttpRoutes(appContainer))

  // Feishu Webhook（如果配置了）
  .use(
    createFeishuTrigger(appContainer, {
      app_id: process.env.FEISHU_APP_ID ?? '',
      app_secret: process.env.FEISHU_APP_SECRET ?? '',
      verification_token: process.env.FEISHU_VERIFICATION_TOKEN ?? '',
    }),
  )

  // Telegram Webhook（如果配置了）
  .use(
    createTelegramTrigger(appContainer, {
      bot_token: process.env.TELEGRAM_BOT_TOKEN ?? '',
      webhook_url: process.env.TELEGRAM_WEBHOOK_URL,
      allowed_chat_ids: process.env.TELEGRAM_ALLOWED_CHAT_IDS
        ?.split(',')
        .map((id) => parseInt(id.trim())),
    }),
  )

  // 根路由
  .get('/', () => ({
    name: 'Zeta Hub Gateway',
    version: '0.0.1',
    endpoints: {
      http: '/api/v1',
      feishu: '/feishu',
      telegram: '/telegram',
    },
  }))

// ============ 启动服务 ============

const port = parseInt(process.env.PORT ?? '3000')

app.listen(port)

console.log(`
  Zeta Hub Gateway is running!

  🌐 HTTP API: http://localhost:${port}/api/v1
  📱 Feishu:   http://localhost:${port}/feishu/webhook
  🤖 Telegram: http://localhost:${port}/telegram/webhook

  Storage: ${config.storage}
  Providers: ${appContainer.providerService.getAll().map((p) => p.name).join(', ')}
`)
