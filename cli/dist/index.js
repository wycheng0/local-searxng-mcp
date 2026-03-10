#!/usr/bin/env bun
/**
 * Zeta CLI - Command line interface for Zeta Hub
 */
import { Command } from 'commander';
import { ApiClient } from './api';
import { ConfigManager } from './config';
import { createUI } from './ui';
import { registerCommands } from './commands';
import { startREPL } from './repl';
const program = new Command();
program
    .name('zeta')
    .description('CLI for Zeta Hub - AI Chat Interface')
    .version('0.0.1')
    .option('-u, --url <url>', 'Gateway URL')
    .option('--no-color', 'Disable colors')
    .option('--json', 'Output as JSON');
async function main() {
    // 解析命令行参数（但不执行）
    program.parseOptions(process.argv.slice(2));
    const options = program.opts();
    // 加载配置
    const configManager = new ConfigManager();
    const config = configManager.load();
    // 命令行参数覆盖配置
    if (options.url) {
        config.gateway.baseUrl = options.url;
    }
    if (options.noColor) {
        config.ui.theme = 'none';
    }
    // 初始化 API 客户端
    const api = new ApiClient({
        baseUrl: config.gateway.baseUrl,
        timeout: config.gateway.timeout,
    });
    // 初始化 UI
    const ui = createUI(config.ui.theme);
    // 命令上下文
    const ctx = { api, config, ui };
    // 注册子命令
    registerCommands(program, ctx);
    // 检查是否有子命令
    const hasSubCommand = process.argv.slice(2).length > 0;
    if (!hasSubCommand) {
        // 无子命令，启动 REPL
        try {
            await startREPL(ctx);
        }
        catch (error) {
            ui.renderError(error);
            process.exit(1);
        }
    }
    else {
        // 有子命令，执行命令
        program.parse();
    }
}
main().catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
});
