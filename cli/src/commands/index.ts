/**
 * 命令模块导出
 */

import type { Command } from 'commander'
import type { CommandContext } from '../types'
import { registerChatCommand } from './chat'
import { registerConvCommand } from './conv'
import { registerModelCommand } from './model'
import { registerConfigCommand } from './config'

/**
 * 注册所有命令
 */
export function registerCommands(
  program: Command,
  ctx: CommandContext
): void {
  registerChatCommand(program, ctx)
  registerConvCommand(program, ctx)
  registerModelCommand(program, ctx)
  registerConfigCommand(program, ctx)
}
