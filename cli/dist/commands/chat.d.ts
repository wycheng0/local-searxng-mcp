/**
 * chat 命令 - 发送单条消息
 */
import type { Command } from 'commander';
import type { CommandContext } from '../types';
export declare function registerChatCommand(program: Command, ctx: CommandContext): void;
