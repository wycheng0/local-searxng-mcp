/**
 * REPL 内置命令
 */
/**
 * 创建内置命令
 */
export function createBuiltinCommands(api, ui) {
    const commands = new Map();
    // /help - 显示帮助
    commands.set('/help', {
        name: '/help',
        description: 'Show help message',
        execute: async () => {
            console.log();
            console.log('REPL Commands:');
            console.log('  /help           Show this help');
            console.log('  /new            Start a new conversation');
            console.log('  /list           List recent conversations');
            console.log('  /model [name]   Show or switch model');
            console.log('  /info           Show current session info');
            console.log('  /clear          Clear screen');
            console.log('  /exit           Exit REPL');
            console.log();
            console.log('Tips:');
            console.log('  - Type your message and press Enter to chat');
            console.log('  - Use Ctrl+C twice to exit');
            console.log();
        },
    });
    // /new - 创建新对话
    commands.set('/new', {
        name: '/new',
        description: 'Start a new conversation',
        execute: async (session) => {
            await session.createNewConversation();
            ui.renderSuccess('New conversation created');
            const state = session.getState();
            ui.renderInfo(`Conversation: ${state.conversationId}`);
        },
    });
    // /list - 列出对话
    commands.set('/list', {
        name: '/list',
        description: 'List recent conversations',
        execute: async () => {
            // TODO: 需要在 Gateway 添加列表 API
            ui.renderWarning('Conversation listing not implemented yet');
            ui.renderInfo('This feature requires a /api/v1/conversations GET endpoint');
        },
    });
    // /model - 切换模型
    commands.set('/model', {
        name: '/model',
        description: 'Show or switch model',
        usage: '/model [provider/model]',
        execute: async (session, args) => {
            if (args.length === 0) {
                // 显示当前模型
                const state = session.getState();
                console.log();
                console.log(`Current model: ${state.provider}/${state.model}`);
                console.log();
                // 显示可用模型
                try {
                    const providers = await api.getProviders();
                    console.log('Available models:');
                    for (const p of providers.providers) {
                        if (p.isAvailable) {
                            console.log(`  ${p.name}: ${p.models.join(', ')}`);
                        }
                    }
                    console.log();
                }
                catch {
                    ui.renderWarning('Could not fetch available models');
                }
            }
            else {
                // 切换模型
                const modelArg = args[0];
                const parts = modelArg.split('/');
                if (parts.length === 2) {
                    const [provider, model] = parts;
                    await session.switchModel(provider, model);
                    ui.renderSuccess(`Switched to ${provider}/${model}`);
                }
                else {
                    // 只有模型名，保持当前 provider
                    const state = session.getState();
                    await session.switchModel(state.provider, modelArg);
                    ui.renderSuccess(`Switched to ${state.provider}/${modelArg}`);
                }
            }
        },
    });
    // /info - 显示会话信息
    commands.set('/info', {
        name: '/info',
        description: 'Show current session info',
        execute: async (session) => {
            ui.renderConversationInfo(session.getState());
        },
    });
    // /clear - 清屏
    commands.set('/clear', {
        name: '/clear',
        description: 'Clear screen',
        execute: async () => {
            console.clear();
        },
    });
    // /exit - 退出
    commands.set('/exit', {
        name: '/exit',
        description: 'Exit REPL',
        execute: async () => {
            return true; // 返回 true 表示退出
        },
    });
    // 别名
    commands.set('/quit', commands.get('/exit'));
    commands.set('/q', commands.get('/exit'));
    return commands;
}
