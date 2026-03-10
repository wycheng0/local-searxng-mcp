/**
 * 命令模块导出
 */
import type { Command } from 'commander';
import type { CommandContext } from '../types';
/**
 * 注册所有命令
 */
export declare function registerCommands(program: Command, ctx: CommandContext): void;
