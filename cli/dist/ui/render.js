/**
 * 消息渲染器
 */
/**
 * 流式渲染器 - 用于流式输出
 */
export class StreamRenderer {
    theme;
    buffer = '';
    started = false;
    constructor(theme) {
        this.theme = theme;
    }
    /**
     * 写入内容块
     */
    write(delta) {
        if (!this.started) {
            this.started = true;
            process.stdout.write('\n');
        }
        this.buffer += delta;
        process.stdout.write(delta);
    }
    /**
     * 完成渲染
     */
    end() {
        if (this.buffer) {
            console.log();
        }
    }
    /**
     * 重置
     */
    reset() {
        this.buffer = '';
        this.started = false;
    }
    /**
     * 获取已渲染内容
     */
    getContent() {
        return this.buffer;
    }
}
/**
 * 创建 UI 组件
 */
export function createUIComponents(theme, createSpinner) {
    return {
        // ============ 消息渲染 ============
        renderUserMessage(content) {
            console.log();
            console.log(theme.user(theme.bold('You:')) + ' ' + content);
        },
        renderAssistantMessage(content, streaming = false) {
            if (!streaming) {
                console.log();
                console.log(theme.assistant(theme.bold('Assistant:')));
            }
            console.log(content);
        },
        renderSystemMessage(content) {
            console.log();
            console.log(theme.system(theme.bold('System:')) + ' ' + theme.dim(content));
        },
        renderError(error) {
            const message = error instanceof Error ? error.message : error;
            console.error();
            console.error(theme.error(theme.symbols.cross + ' Error: ' + message));
        },
        renderSuccess(message) {
            console.log(theme.success(theme.symbols.check + ' ' + message));
        },
        renderWarning(message) {
            console.log(theme.warning(theme.symbols.bullet + ' ' + message));
        },
        renderInfo(message) {
            console.log(theme.info(theme.symbols.bullet + ' ' + message));
        },
        // ============ 流式渲染 ============
        createStreamRenderer() {
            return new StreamRenderer(theme);
        },
        // ============ 状态指示 ============
        renderSpinner(message) {
            return createSpinner(message);
        },
        // ============ 帮助 & 信息 ============
        renderWelcome() {
            console.log();
            console.log(theme.bold(theme.primary('Welcome to Zeta CLI')));
            console.log(theme.dim('Type your message to chat, or /help for commands.'));
            console.log();
        },
        renderHelp(commands) {
            console.log();
            console.log(theme.bold('Available Commands:'));
            console.log();
            for (const cmd of commands) {
                const aliasesList = cmd.aliases?.() ?? [];
                const aliases = aliasesList.length
                    ? theme.dim(` (${aliasesList.join(', ')})`)
                    : '';
                console.log(`  ${theme.primary(cmd.name())}${aliases}`);
                console.log(`    ${theme.dim(cmd.description())}`);
            }
            console.log();
            console.log(theme.bold('REPL Commands:'));
            console.log();
            console.log(`  ${theme.primary('/help')}     Show this help`);
            console.log(`  ${theme.primary('/new')}      Create a new conversation`);
            console.log(`  ${theme.primary('/list')}     List conversations`);
            console.log(`  ${theme.primary('/model')}    Switch model`);
            console.log(`  ${theme.primary('/clear')}    Clear screen`);
            console.log(`  ${theme.primary('/exit')}     Exit REPL`);
            console.log();
        },
        renderConversationInfo(session) {
            console.log();
            console.log(theme.bold('Current Session:'));
            console.log(`  ${theme.dim('Provider:')} ${theme.primary(session.provider)}`);
            console.log(`  ${theme.dim('Model:')} ${theme.primary(session.model)}`);
            if (session.conversationId) {
                console.log(`  ${theme.dim('Conversation:')} ${theme.dim(session.conversationId)}`);
                console.log(`  ${theme.dim('Messages:')} ${session.messageCount}`);
            }
            console.log();
        },
        // ============ 工具 ============
        renderDivider() {
            console.log(theme.dim('─'.repeat(50)));
        },
        newLine() {
            console.log();
        },
    };
}
