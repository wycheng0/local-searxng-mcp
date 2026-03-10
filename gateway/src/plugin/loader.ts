/**
 * 插件加载器
 *
 * 扫描 plugins/ 目录下所有 xxx-provider 文件夹，动态导入并调用 init 函数
 */

import { readdir, stat } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import type { BaseProviderAdapter } from '../provider/base'

/** 插件加载器配置 */
export interface PluginLoaderOptions {
  /** 插件目录路径 */
  pluginDir: string
  /** 是否启用调试日志 */
  debug?: boolean
}

/** 插件初始化函数签名 */
export type PluginInitFunction = (container: unknown) => Promise<BaseProviderAdapter>

/** 已加载的插件信息 */
export interface LoadedPlugin {
  /** 插件名称（目录名） */
  name: string
  /** 插件实例 */
  adapter: BaseProviderAdapter
}

/** 加载错误 */
export class PluginLoadError extends Error {
  constructor(
    message: string,
    public readonly pluginName?: string,
    public readonly cause?: Error,
  ) {
    super(message)
    this.name = 'PluginLoadError'
  }
}

/**
 * 判断目录名是否符合 provider 插件命名规范
 * 必须以 -provider 结尾
 */
function isProviderDirectory(name: string): boolean {
  return name.endsWith('-provider')
}

/**
 * 扫描并加载所有 provider 插件
 *
 * @param options 插件加载器配置
 * @param container 应用容器（用于初始化插件）
 * @returns 已加载的插件列表
 */
export async function loadProviderPlugins(
  options: PluginLoaderOptions,
  container: unknown,
): Promise<LoadedPlugin[]> {
  const { pluginDir, debug = false } = options

  if (debug) {
    console.log(`[PluginLoader] Scanning directory: ${pluginDir}`)
  }

  const plugins: LoadedPlugin[] = []

  try {
    // 读取插件目录
    const entries = await readdir(pluginDir, { withFileTypes: true })

    for (const entry of entries) {
      // 只处理目录，且目录名必须以 -provider 结尾
      if (!entry.isDirectory() || !isProviderDirectory(entry.name)) {
        continue
      }

      const pluginName = entry.name
      const pluginPath = join(pluginDir, pluginName, 'index.ts')

      // 检查 index.ts 是否存在
      try {
        await stat(pluginPath)
      } catch {
        if (debug) {
          console.log(`[PluginLoader] Skipping ${pluginName}: no index.ts found`)
        }
        continue
      }

      if (debug) {
        console.log(`[PluginLoader] Loading plugin: ${pluginName}`)
      }

      try {
        // 动态导入插件
        // 使用 pathToFileURL 确保 Bun 能正确加载本地模块
        const pluginFileUrl = pathToFileURL(resolve(pluginPath)).href
        const module = await import(pluginFileUrl)

        // 检查是否有 init 函数
        if (typeof module.init !== 'function') {
          throw new PluginLoadError(
            `Plugin ${pluginName} does not export an init function`,
            pluginName,
          )
        }

        // 调用 init 函数并获取 adapter
        // 支持两种签名：
        // 1. init(container) -> 返回 adapter（推荐的新方式）
        // 2. init(register) -> 通过 register 回调注册 provider（旧方式）
        const initFn = module.init as PluginInitFunction
        const containerObj = container as { config?: unknown; register?: (provider: BaseProviderAdapter) => void }

        // 检查是否期望 register 回调（旧 API）
        if (typeof containerObj.register === 'function') {
          // 旧 API 已不再支持，抛出错误提示开发者迁移到新 API
          throw new PluginLoadError(
            `Plugin ${pluginName} uses deprecated init(register) API. Please update to init(container) -> Promise<BaseProviderAdapter>`,
            pluginName,
          )
        } else {
          // 新 API: init(container) -> 返回 adapter
          const adapter = await initFn(containerObj)
          plugins.push({
            name: pluginName,
            adapter,
          })
        }

        if (debug) {
          console.log(`[PluginLoader] Successfully loaded plugin: ${pluginName}`)
        }
      } catch (error) {
        if (error instanceof PluginLoadError) {
          throw error
        }
        const cause = error instanceof Error ? error : new Error(String(error))
        throw new PluginLoadError(
          `Failed to load plugin ${pluginName}`,
          pluginName,
          cause,
        )
      }
    }

    if (debug) {
      console.log(`[PluginLoader] Loaded ${plugins.length} plugin(s)`)
    }
  } catch (error) {
    // 如果是 PluginLoadError，直接抛出
    if (error instanceof PluginLoadError) {
      throw error
    }
    const cause = error instanceof Error ? error : new Error(String(error))
    throw new PluginLoadError(
      `Failed to scan plugin directory: ${pluginDir}`,
      undefined,
      cause,
    )
  }

  return plugins
}
