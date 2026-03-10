import { createApplication, InMemoryConversationRepository, JsonFileConversationRepository, type ApplicationContainer, type IProviderService } from 'zeta-core'
import { loadProviderPlugins } from './plugin'
import { providerFactory } from './provider/factory'
import { join } from 'node:path'

/**
 * Gateway 配置
 */
export interface GatewayConfig {
  /** 数据存储类型 */
  storage: 'memory' | 'file'
  /** 文件存储路径（storage=file 时使用） */
  storagePath?: string
  /** 插件目录 */
  pluginDir?: string
  /** 是否启用插件调试日志 */
  debugPlugins?: boolean
}

/**
 * 创建应用容器
 */
export async function createAppContainer(config: GatewayConfig): Promise<ApplicationContainer> {
  // 创建仓储
  const repository =
    config.storage === 'file'
      ? new JsonFileConversationRepository(config.storagePath)
      : new InMemoryConversationRepository()

  // 使用插件系统加载 Provider
  // 默认插件目录为项目根目录的 plugins
  const pluginDir = config.pluginDir ?? join(process.cwd(), 'plugins')

  // 创建 provider 注册回调
  const register = (provider: IProviderService) => {
    providerFactory.register(provider)
  }

  // 加载插件
  await loadProviderPlugins(
    {
      pluginDir,
      debug: config.debugPlugins ?? false,
    },
    { config, register },
  )

  // 从 factory 获取所有已注册的 providers
  const providers = providerFactory.getAll()

  // 创建应用容器
  return createApplication({
    conversationRepository: repository,
    providers,
  })
}

/**
 * 从环境变量创建配置
 */
export function createConfigFromEnv(): GatewayConfig {
  return {
    storage: (process.env.STORAGE_TYPE as 'memory' | 'file') ?? 'memory',
    storagePath: process.env.STORAGE_PATH ?? './data/conversations',
    pluginDir: process.env.PLUGIN_DIR,
    debugPlugins: process.env.DEBUG_PLUGINS === 'true',
  }
}
