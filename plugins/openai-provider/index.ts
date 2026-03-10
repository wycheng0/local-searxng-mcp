import { OpenAIAdapter } from 'zeta-core'

/**
 * OpenAI Provider Plugin
 *
 * 从环境变量读取配置：
 * - OPENAI_API_KEY: OpenAI API 密钥
 * - OPENAI_BASE_URL: API 基础 URL（可选，默认 https://api.openai.com/v1）
 */

/**
 * 初始化 OpenAI Provider 插件
 *
 * @param container - 应用容器（包含配置）
 * @returns Provider 适配器实例
 */
export async function init(container: unknown): Promise<OpenAIAdapter> {
  const apiKey = (container as any)?.config?.plugins?.openai?.apiKey ?? process.env.OPENAI_API_KEY
  const baseUrl = (container as any)?.config?.plugins?.openai?.baseUrl ?? process.env.OPENAI_BASE_URL

  // 无 API KEY 时打印警告且不注册 provider
  if (!apiKey) {
    console.warn('[openai-provider] OPENAI_API_KEY is not set. OpenAI provider will not be registered.')
    throw new Error('OPENAI_API_KEY is required')
  }

  // 创建 OpenAI Provider
  const provider = new OpenAIAdapter({
    apiKey,
    baseUrl,
  })

  console.log('[openai-provider] OpenAI provider registered successfully.')

  return provider
}
