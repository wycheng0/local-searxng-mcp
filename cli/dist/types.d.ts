/**
 * CLI 全局类型定义
 */
import type { ApiClient } from './api';
import type { CliConfig } from './config';
import type { UIComponents } from './ui';
/**
 * 命令上下文 - 传递给所有子命令
 */
export interface CommandContext {
    api: ApiClient;
    config: CliConfig;
    ui: UIComponents;
}
/**
 * REPL 会话状态
 */
export interface SessionState {
    conversationId: string | null;
    provider: string;
    model: string;
    messageCount: number;
    createdAt: Date;
}
