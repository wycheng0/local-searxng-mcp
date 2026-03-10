/**
 * CLI 配置管理
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs'
import { join } from 'path'
import { homedir } from 'os'

/**
 * CLI 配置结构
 */
export interface CliConfig {
  // Gateway 连接
  gateway: {
    baseUrl: string
    timeout: number
  }

  // 默认设置
  defaults: {
    provider: string
    model: string
    stream: boolean
  }

  // UI 设置
  ui: {
    theme: 'dark' | 'light' | 'none'
    showTokens: boolean
  }
}

/**
 * 默认配置
 */
export const DEFAULT_CONFIG: CliConfig = {
  gateway: {
    baseUrl: 'http://localhost:3000',
    timeout: 60000,
  },
  defaults: {
    provider: 'openai',
    model: 'gpt-4o-mini',
    stream: true,
  },
  ui: {
    theme: 'dark',
    showTokens: true,
  },
}

/**
 * 配置管理器
 */
export class ConfigManager {
  private configDir: string
  private configPath: string
  private config: CliConfig

  constructor() {
    this.configDir = join(homedir(), '.zeta')
    this.configPath = join(this.configDir, 'config.json')
    this.config = { ...DEFAULT_CONFIG }
  }

  /**
   * 加载配置
   * 优先级：命令行 > 环境变量 > 配置文件 > 默认值
   */
  load(): CliConfig {
    // 1. 从文件加载
    this.loadFromFile()

    // 2. 从环境变量覆盖
    this.loadFromEnv()

    return this.config
  }

  /**
   * 从文件加载配置
   */
  private loadFromFile(): void {
    if (!existsSync(this.configPath)) {
      return
    }

    try {
      const content = readFileSync(this.configPath, 'utf-8')
      const fileConfig = JSON.parse(content) as Partial<CliConfig>
      this.config = this.mergeConfig(this.config, fileConfig)
    } catch {
      // 忽略解析错误
    }
  }

  /**
   * 从环境变量加载配置
   */
  private loadFromEnv(): void {
    const envMapping: Record<string, (value: string) => void> = {
      ZETA_GATEWAY_URL: (v) => (this.config.gateway.baseUrl = v),
      ZETA_GATEWAY_TIMEOUT: (v) => (this.config.gateway.timeout = parseInt(v)),
      ZETA_DEFAULT_PROVIDER: (v) => (this.config.defaults.provider = v),
      ZETA_DEFAULT_MODEL: (v) => (this.config.defaults.model = v),
      ZETA_DEFAULT_STREAM: (v) => (this.config.defaults.stream = v === 'true'),
      ZETA_UI_THEME: (v) => {
        if (['dark', 'light', 'none'].includes(v)) {
          this.config.ui.theme = v as 'dark' | 'light' | 'none'
        }
      },
      ZETA_UI_SHOW_TOKENS: (v) => (this.config.ui.showTokens = v === 'true'),
    }

    for (const [envKey, setter] of Object.entries(envMapping)) {
      const value = process.env[envKey]
      if (value) {
        setter(value)
      }
    }
  }

  /**
   * 合并配置
   */
  private mergeConfig(base: CliConfig, override: Partial<CliConfig>): CliConfig {
    return {
      gateway: { ...base.gateway, ...override.gateway },
      defaults: { ...base.defaults, ...override.defaults },
      ui: { ...base.ui, ...override.ui },
    }
  }

  /**
   * 保存配置到文件
   */
  save(config: Partial<CliConfig>): void {
    this.config = this.mergeConfig(this.config, config)

    if (!existsSync(this.configDir)) {
      mkdirSync(this.configDir, { recursive: true })
    }

    writeFileSync(this.configPath, JSON.stringify(this.config, null, 2))
  }

  /**
   * 获取当前配置
   */
  getConfig(): CliConfig {
    return { ...this.config }
  }

  /**
   * 获取配置文件路径
   */
  getConfigPath(): string {
    return this.configPath
  }

  /**
   * 设置单个配置项
   */
  set(key: string, value: string): boolean {
    const keys = key.split('.')
    let current: Record<string, unknown> = this.config as unknown as Record<string, unknown>

    for (let i = 0; i < keys.length - 1; i++) {
      const k = keys[i]
      if (!(k in current) || typeof current[k] !== 'object' || current[k] === null) {
        return false
      }
      current = current[k] as Record<string, unknown>
    }

    const lastKey = keys[keys.length - 1]

    // 类型转换
    if (typeof current[lastKey] === 'number') {
      current[lastKey] = parseInt(value)
    } else if (typeof current[lastKey] === 'boolean') {
      current[lastKey] = value === 'true'
    } else {
      current[lastKey] = value
    }

    return true
  }

  /**
   * 获取单个配置项
   */
  get(key: string): unknown {
    const keys = key.split('.')
    let current: unknown = this.config

    for (const k of keys) {
      if (typeof current !== 'object' || current === null) {
        return undefined
      }
      current = (current as Record<string, unknown>)[k]
    }

    return current
  }
}
