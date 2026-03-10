/**
 * REPL 内置命令
 */
import type { REPLSession } from './session';
import type { UIComponents } from '../ui';
import type { ApiClient } from '../api';
/**
 * REPL 命令
 */
export interface REPLCommand {
    name: string;
    description: string;
    usage?: string;
    execute(session: REPLSession, args: string[]): Promise<boolean | void>;
}
/**
 * 创建内置命令
 */
export declare function createBuiltinCommands(api: ApiClient, ui: UIComponents): Map<string, REPLCommand>;
