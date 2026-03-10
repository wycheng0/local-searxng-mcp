/**
 * model 命令 - 模型配置
 */
export function registerModelCommand(program, ctx) {
    const model = program.command('model').description('Model management');
    // model list - 列出可用模型
    model
        .command('list')
        .description('List available models')
        .action(async () => {
        try {
            const spinner = ctx.ui.renderSpinner('Fetching models...');
            const response = await ctx.api.getProviders();
            spinner.succeed('Models loaded');
            console.log();
            console.log('Available Providers and Models:');
            console.log();
            for (const provider of response.providers) {
                const status = provider.isAvailable ? '✓' : '✗';
                const statusText = provider.isAvailable
                    ? 'available'
                    : 'unavailable';
                console.log(`  ${status} ${provider.name} (${statusText})`);
                if (provider.models.length > 0) {
                    for (const m of provider.models) {
                        console.log(`      - ${m}`);
                    }
                }
                else {
                    console.log('      (no models)');
                }
                console.log();
            }
        }
        catch (error) {
            ctx.ui.renderError(error);
            process.exit(1);
        }
    });
    // model providers - 列出提供商
    model
        .command('providers')
        .description('List available providers')
        .action(async () => {
        try {
            const spinner = ctx.ui.renderSpinner('Fetching providers...');
            const response = await ctx.api.getProviders();
            spinner.succeed('Providers loaded');
            console.log();
            console.log('Available Providers:');
            console.log();
            for (const provider of response.providers) {
                const status = provider.isAvailable ? '✓' : '✗';
                console.log(`  ${status} ${provider.name} - ${provider.models.length} models`);
            }
            console.log();
        }
        catch (error) {
            ctx.ui.renderError(error);
            process.exit(1);
        }
    });
}
