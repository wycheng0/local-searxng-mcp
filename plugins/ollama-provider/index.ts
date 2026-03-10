import { OllamaAdapter } from 'zeta-core'

/**
 * Ollama Provider Plugin
 *
 * 从环境变量读取配置：
 * - OLLAMA_BASE_URL: API 基础 URL（可选，默认 http://localhost:11434）
 *
 * Ollama 是本地部署的模型服务，无需 API KEY
 */

/**
 * 初始化 Ollama Provider 插件
 *
 * @param container - 应用容器（包含配置）
 * @returns Provider 适配器实例
 */
export async function init(container: unknown): Promise<OllamaAdapter> {
  const baseUrl = (container as any)?.config?.plugins?.ollama?.baseUrl ?? process.env.OLLAMA_BASE_URL

  // Ollama 本地模型无需 API KEY，直接创建 provider
  const provider = new OllamaAdapter({
    baseUrl: baseUrl || 'http://localhost:11434',
  })

  console.log('[ollama-provider] Ollama provider registered successfully.')

  return provider
}
