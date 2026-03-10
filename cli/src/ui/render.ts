/**
 * 消息渲染器
 */

import type { Theme } from './theme'
import type { SpinnerController } from './spinner'
import type { SessionState } from '../types'
import type { Command } from 'commander'

/**
 * 流式渲染器 - 用于流式输出
 */
export class StreamRenderer {
  private buffer = ''
  private started = false

  constructor(private theme: Theme) {}

  /**
   * 写入内容块
   */
  write(delta: string): void {
    if (!this.started) {
      this.started = true
      process.stdout.write('\n')
    }
    this.buffer += delta
    process.stdout.write(delta)
  }

  /**
   * 完成渲染
   */
  end(): void {
    if (this.buffer) {
      console.log()
    }
  }

  /**
   * 重置
   */
  reset(): void {
    this.buffer = ''
    this.started = false
  }

  /**
   * 获取已渲染内容
   */
  getContent(): string {
    return this.buffer
  }
}

/**
 * UI 组件集合
 */
export interface UIComponents {
  // 消息渲染
  renderUserMessage(content: string): void
  renderAssistantMessage(content: string, streaming?: boolean): void
  renderSystemMessage(content: string): void
  renderError(error: Error | string): void
  renderSuccess(message: string): void
  renderWarning(message: string): void
  renderInfo(message: string): void

  // 流式渲染
  createStreamRenderer(): StreamRenderer

  // 状态指示
  renderSpinner(message: string): SpinnerController

  // 帮助 & 信息
  renderWelcome(): void
  renderHelp(commands: Command[]): void
  renderConversationInfo(session: SessionState): void

  // 分隔线
  renderDivider(): void
  newLine(): void
}

/**
 * 创建 UI 组件
 */
export function createUIComponents(
  theme: Theme,
  createSpinner: (message: string) => SpinnerController
): UIComponents {
  return {
    // ============ 消息渲染 ============

    renderUserMessage(content: string): void {
      console.log()
      console.log(theme.user(theme.bold('You:')) + ' ' + content)
    },

    renderAssistantMessage(content: string, streaming = false): void {
      if (!streaming) {
        console.log()
        console.log(theme.assistant(theme.bold('Assistant:')))
      }
      console.log(content)
    },

    renderSystemMessage(content: string): void {
      console.log()
      console.log(theme.system(theme.bold('System:')) + ' ' + theme.dim(content))
    },

    renderError(error: Error | string): void {
      const message = error instanceof Error ? error.message : error
      console.error()
      console.error(theme.error(theme.symbols.cross + ' Error: ' + message))
    },

    renderSuccess(message: string): void {
      console.log(theme.success(theme.symbols.check + ' ' + message))
    },

    renderWarning(message: string): void {
      console.log(theme.warning(theme.symbols.bullet + ' ' + message))
    },

    renderInfo(message: string): void {
      console.log(theme.info(theme.symbols.bullet + ' ' + message))
    },

    // ============ 流式渲染 ============

    createStreamRenderer(): StreamRenderer {
      return new StreamRenderer(theme)
    },

    // ============ 状态指示 ============

    renderSpinner(message: string): SpinnerController {
      return createSpinner(message)
    },

    // ============ 帮助 & 信息 ============

    renderWelcome(): void {
      console.log()
      console.log(theme.bold(theme.primary('Welcome to Zeta CLI')))
      console.log(theme.dim('Type your message to chat, or /help for commands.'))
      console.log()
    },

    renderHelp(commands: Command[]): void {
      console.log()
      console.log(theme.bold('Available Commands:'))
      console.log()

      for (const cmd of commands) {
        const aliasesList = cmd.aliases?.() ?? []
        const aliases = aliasesList.length
          ? theme.dim(` (${aliasesList.join(', ')})`)
          : ''
        console.log(
          `  ${theme.primary(cmd.name())}${aliases}`
        )
        console.log(`    ${theme.dim(cmd.description())}`)
      }

      console.log()
      console.log(theme.bold('REPL Commands:'))
      console.log()
      console.log(`  ${theme.primary('/help')}     Show this help`)
      console.log(`  ${theme.primary('/new')}      Create a new conversation`)
      console.log(`  ${theme.primary('/list')}     List conversations`)
      console.log(`  ${theme.primary('/model')}    Switch model`)
      console.log(`  ${theme.primary('/clear')}    Clear screen`)
      console.log(`  ${theme.primary('/exit')}     Exit REPL`)
      console.log()
    },

    renderConversationInfo(session: SessionState): void {
      console.log()
      console.log(theme.bold('Current Session:'))
      console.log(
        `  ${theme.dim('Provider:')} ${theme.primary(session.provider)}`
      )
      console.log(`  ${theme.dim('Model:')} ${theme.primary(session.model)}`)
      if (session.conversationId) {
        console.log(
          `  ${theme.dim('Conversation:')} ${theme.dim(session.conversationId)}`
        )
        console.log(
          `  ${theme.dim('Messages:')} ${session.messageCount}`
        )
      }
      console.log()
    },

    // ============ 工具 ============

    renderDivider(): void {
      console.log(theme.dim('─'.repeat(50)))
    },

    newLine(): void {
      console.log()
    },
  }
}
