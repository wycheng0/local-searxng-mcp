/**
 * REPL 主循环
 */
import { REPLSession } from './session';
import { createInputHandler } from './input';
import { createBuiltinCommands } from './commands';
/**
 * 启动 REPL
 */
export async function startREPL(ctx) {
    const session = new REPLSession(ctx.api, ctx.config);
    const input = createInputHandler();
    const commands = createBuiltinCommands(ctx.api, ctx.ui);
    // 显示欢迎信息
    ctx.ui.renderWelcome();
    // 初始化会话
    const spinner = ctx.ui.renderSpinner('Connecting...');
    try {
        await session.init();
        spinner.succeed('Connected');
    }
    catch (error) {
        spinner.fail('Connection failed');
        ctx.ui.renderError(error);
        process.exit(1);
    }
    // 显示会话信息
    ctx.ui.renderConversationInfo(session.getState());
    let ctrlCCount = 0;
    // 主循环
    while (true) {
        try {
            const userInput = await input.readLine('> ');
            // 重置 Ctrl+C 计数
            ctrlCCount = 0;
            if (!userInput.trim()) {
                continue;
            }
            // 检查是否是内置命令
            if (userInput.startsWith('/')) {
                const [cmdName, ...args] = userInput.trim().split(/\s+/);
                const cmd = commands.get(cmdName);
                if (cmd) {
                    const shouldExit = await cmd.execute(session, args);
                    if (shouldExit) {
                        break;
                    }
                }
                else {
                    ctx.ui.renderError(`Unknown command: ${cmdName}`);
                    ctx.ui.renderInfo('Type /help for available commands');
                }
            }
            else {
                // 发送消息
                await handleChat(ctx, session, userInput);
            }
        }
        catch (error) {
            const err = error;
            // 处理 Ctrl+C
            if (err.message === 'SIGINT') {
                ctrlCCount++;
                if (ctrlCCount >= 2) {
                    console.log('\nGoodbye!');
                    break;
                }
                console.log('\nPress Ctrl+C again to exit, or type /exit');
                continue;
            }
            ctx.ui.renderError(err);
        }
    }
    input.close();
}
/**
 * 处理聊天消息
 */
async function handleChat(ctx, session, content) {
    // 显示用户消息
    ctx.ui.renderUserMessage(content);
    // 创建流式渲染器
    const streamRenderer = ctx.ui.createStreamRenderer();
    try {
        const stream = session.sendMessage(content);
        let hasError = false;
        for await (const event of stream) {
            if (event.type === 'content') {
                // Gateway 返回的 data 直接是字符串
                const delta = typeof event.data === 'string'
                    ? event.data
                    : event.data.delta ?? '';
                if (delta) {
                    streamRenderer.write(delta);
                }
            }
            else if (event.type === 'error') {
                hasError = true;
                const errorData = event.data;
                // 只有在有实际错误消息时才显示
                if (errorData?.message) {
                    ctx.ui.renderError(errorData.message);
                }
            }
            else if (event.type === 'done') {
                streamRenderer.end();
                // 显示 token 使用（如果启用）
                if (ctx.config.ui.showTokens) {
                    const data = event.data;
                    if (data?.usage) {
                        ctx.ui.newLine();
                        ctx.ui.renderInfo(`Tokens: ${data.usage.prompt} prompt + ${data.usage.completion} completion = ${data.usage.total} total`);
                    }
                }
                break; // Exit loop when done is received
            }
        }
        // 确保 streamRenderer 结束
        streamRenderer.end();
    }
    catch (error) {
        streamRenderer.end();
        const errMsg = error.message || '';
        // 忽略 socket 连接关闭的错误
        if (!errMsg.includes('socket') && !errMsg.includes('connection')) {
            ctx.ui.renderError(error);
        }
    }
    ctx.ui.newLine();
}
