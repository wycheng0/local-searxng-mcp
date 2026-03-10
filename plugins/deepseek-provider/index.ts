import { DeepSeekAdapter } from 'zeta-core'

/**
 * DeepSeek Provider Plugin
 *
 * 从环境变量读取配置：
 * - DEEPSEEK_API_KEY: DeepSeek API 密钥
 * - DEEPSEEK_BASE_URL: API 基础 URL（可选，默认 https://api.deepseek.com/v1）
 */

/**
 * 初始化 DeepSeek Provider 插件
 *
 * @param container - 应用容器（包含配置）
 * @returns Provider 适配器实例
 */
export async function init(container: unknown): Promise<DeepSeekAdapter> {
  const apiKey = (container as any)?.config?.plugins?.deepseek?.apiKey ?? process.env.DEEPSEEK_API_KEY
  const baseUrl = (container as any)?.config?.plugins?.deepseek?.baseUrl ?? process.env.DEEPSEEK_BASE_URL

  // 无 API KEY 时打印警告且不注册 provider
  if (!apiKey) {
    console.warn('[deepseek-provider] DEEPSEEK_API_KEY is not set. DeepSeek provider will not be registered.')
    throw new Error('DEEPSEEK_API_KEY is required')
  }

  // 创建 DeepSeek Provider
  const provider = new DeepSeekAdapter({
    apiKey,
    baseUrl,
  })

  console.log('[deepseek-provider] DeepSeek provider registered successfully.')

  return provider
}
