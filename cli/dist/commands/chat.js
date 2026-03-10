/**
 * chat 命令 - 发送单条消息
 */
export function registerChatCommand(program, ctx) {
    program
        .command('chat <message>')
        .description('Send a message and get a response')
        .option('-c, --conversation <id>', 'Conversation ID')
        .option('-m, --model <model>', 'Model to use (format: provider/model or just model)')
        .option('-p, --provider <provider>', 'Provider to use')
        .option('--no-stream', 'Disable streaming output')
        .option('--temperature <number>', 'Temperature', parseFloat)
        .option('--max-tokens <number>', 'Max tokens', parseInt)
        .action(async (message, options) => {
        try {
            // 解析模型参数 (支持 provider/model 格式)
            let provider = options.provider;
            let model = options.model;
            if (options.model?.includes('/')) {
                const [p, m] = options.model.split('/');
                provider = p;
                model = m;
            }
            // 创建或使用现有对话
            let conversationId = options.conversation;
            if (!conversationId) {
                const spinner = ctx.ui.renderSpinner('Creating conversation...');
                const conv = await ctx.api.createConversation({
                    provider,
                    model,
                });
                conversationId = conv.id;
                spinner.succeed('Conversation created');
            }
            // 显示用户消息
            ctx.ui.renderUserMessage(message);
            // 发送消息
            if (options.stream !== false && ctx.config.defaults.stream) {
                // 流式输出
                const streamRenderer = ctx.ui.createStreamRenderer();
                let hasContent = false;
                let hasError = false;
                try {
                    for await (const event of ctx.api.streamMessage(conversationId, message, {
                        temperature: options.temperature,
                        maxTokens: options.maxTokens,
                    })) {
                        if (event.type === 'content') {
                            // Gateway 返回的 data 直接是字符串
                            const delta = typeof event.data === 'string'
                                ? event.data
                                : event.data.delta ?? '';
                            if (delta) {
                                streamRenderer.write(delta);
                                hasContent = true;
                            }
                        }
                        else if (event.type === 'done') {
                            streamRenderer.end();
                            if (ctx.config.ui.showTokens) {
                                const data = event.data;
                                if (data?.usage) {
                                    ctx.ui.newLine();
                                    ctx.ui.renderInfo(`Tokens: ${data.usage.prompt} + ${data.usage.completion} = ${data.usage.total}`);
                                }
                            }
                            break; // Exit the loop when done is received
                        }
                        else if (event.type === 'error') {
                            hasError = true;
                            streamRenderer.end();
                            const errorData = event.data;
                            if (errorData?.message) {
                                ctx.ui.renderError(errorData.message);
                            }
                        }
                    }
                    // 如果没有收到 done 事件但有内容，也要结束渲染
                    streamRenderer.end();
                    // 如果没有收到任何内容且没有错误
                    if (!hasContent && !hasError) {
                        ctx.ui.renderWarning('No response received');
                    }
                }
                catch (streamError) {
                    streamRenderer.end();
                    // 忽略流连接关闭的错误
                    const errMsg = streamError.message || '';
                    if (!errMsg.includes('socket') && !errMsg.includes('connection')) {
                        throw streamError;
                    }
                }
            }
            else {
                // 非流式输出
                const spinner = ctx.ui.renderSpinner('Waiting for response...');
                const response = await ctx.api.sendMessage(conversationId, message, {
                    temperature: options.temperature,
                    maxTokens: options.maxTokens,
                });
                spinner.stop();
                ctx.ui.renderAssistantMessage(response.content);
                if (ctx.config.ui.showTokens && response.usage) {
                    ctx.ui.renderInfo(`Tokens: ${response.usage.prompt} + ${response.usage.completion} = ${response.usage.total}`);
                }
            }
            ctx.ui.newLine();
            ctx.ui.renderInfo(`Conversation ID: ${conversationId}`);
        }
        catch (error) {
            const err = error;
            ctx.ui.renderError(err.message || String(err));
            process.exit(1);
        }
    });
}
