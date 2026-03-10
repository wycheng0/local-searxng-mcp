/**
 * conv 命令 - 对话管理
 */

import type { Command } from 'commander'
import type { CommandContext } from '../types'

export function registerConvCommand(
  program: Command,
  ctx: CommandContext
): void {
  const conv = program.command('conv').description('Conversation management')

  // conv new - 创建新对话
  conv
    .command('new')
    .description('Create a new conversation')
    .option('-p, --provider <name>', 'Provider name')
    .option('-m, --model <name>', 'Model name')
    .option('-s, --system <prompt>', 'System prompt')
    .action(async (options) => {
      try {
        const spinner = ctx.ui.renderSpinner('Creating conversation...')
        const conv = await ctx.api.createConversation({
          provider: options.provider,
          model: options.model,
          systemPrompt: options.system,
        })
        spinner.succeed('Conversation created')

        console.log()
        ctx.ui.renderInfo(`ID: ${conv.id}`)
        ctx.ui.renderInfo(`Provider: ${conv.provider}`)
        ctx.ui.renderInfo(`Model: ${conv.model}`)
      } catch (error) {
        ctx.ui.renderError(error as Error)
        process.exit(1)
      }
    })

  // conv show - 查看对话历史
  conv
    .command('show <id>')
    .description('Show conversation history')
    .action(async (id: string) => {
      try {
        const spinner = ctx.ui.renderSpinner('Loading conversation...')
        const history = await ctx.api.getConversation(id)
        spinner.succeed('Conversation loaded')

        console.log()
        ctx.ui.renderInfo(`Conversation: ${id}`)
        ctx.ui.renderDivider()

        for (const msg of history.messages) {
          if (msg.role === 'user') {
            ctx.ui.renderUserMessage(msg.content)
          } else if (msg.role === 'assistant') {
            ctx.ui.renderAssistantMessage(msg.content)
          } else if (msg.role === 'system') {
            ctx.ui.renderSystemMessage(msg.content)
          }
        }

        ctx.ui.renderDivider()
        ctx.ui.renderInfo(`Total messages: ${history.messages.length}`)
      } catch (error) {
        ctx.ui.renderError(error as Error)
        process.exit(1)
      }
    })

  // conv delete - 删除对话
  conv
    .command('delete <id>')
    .description('Delete a conversation')
    .option('-f, --force', 'Skip confirmation')
    .action(async (id: string, options) => {
      try {
        if (!options.force) {
          ctx.ui.renderWarning(
            `Are you sure you want to delete conversation ${id}?`
          )
          ctx.ui.renderInfo('Use --force to skip confirmation')
          return
        }

        const spinner = ctx.ui.renderSpinner('Deleting conversation...')
        await ctx.api.deleteConversation(id)
        spinner.succeed('Conversation deleted')
      } catch (error) {
        ctx.ui.renderError(error as Error)
        process.exit(1)
      }
    })

  // conv model - 切换对话模型
  conv
    .command('model <id> <provider> <model>')
    .description('Switch conversation model')
    .action(async (id: string, provider: string, model: string) => {
      try {
        const spinner = ctx.ui.renderSpinner('Switching model...')
        await ctx.api.switchModel(id, provider, model)
        spinner.succeed(`Model switched to ${provider}/${model}`)
      } catch (error) {
        ctx.ui.renderError(error as Error)
        process.exit(1)
      }
    })
}
