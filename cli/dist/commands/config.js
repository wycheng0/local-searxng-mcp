/**
 * config 命令 - 配置管理
 */
import { ConfigManager } from '../config';
export function registerConfigCommand(program, ctx) {
    const config = program.command('config').description('Configuration management');
    // config list - 列出配置
    config
        .command('list')
        .description('List all configuration')
        .action(() => {
        const configManager = new ConfigManager();
        const cfg = configManager.getConfig();
        console.log();
        console.log('Configuration:');
        console.log();
        console.log('  Gateway:');
        console.log(`    baseUrl: ${cfg.gateway.baseUrl}`);
        console.log(`    timeout: ${cfg.gateway.timeout}`);
        console.log();
        console.log('  Defaults:');
        console.log(`    provider: ${cfg.defaults.provider}`);
        console.log(`    model: ${cfg.defaults.model}`);
        console.log(`    stream: ${cfg.defaults.stream}`);
        console.log();
        console.log('  UI:');
        console.log(`    theme: ${cfg.ui.theme}`);
        console.log(`    showTokens: ${cfg.ui.showTokens}`);
        console.log();
        console.log(`Config file: ${configManager.getConfigPath()}`);
        console.log();
    });
    // config get - 获取配置项
    config
        .command('get <key>')
        .description('Get a configuration value')
        .action((key) => {
        const configManager = new ConfigManager();
        configManager.load();
        const value = configManager.get(key);
        if (value === undefined) {
            console.log(`Key "${key}" not found`);
            process.exit(1);
        }
        console.log(value);
    });
    // config set - 设置配置项
    config
        .command('set <key> <value>')
        .description('Set a configuration value')
        .action((key, value) => {
        const configManager = new ConfigManager();
        configManager.load();
        const success = configManager.set(key, value);
        if (!success) {
            console.log(`Failed to set "${key}"`);
            process.exit(1);
        }
        configManager.save({});
        console.log(`Set ${key} = ${value}`);
        console.log(`Config saved to: ${configManager.getConfigPath()}`);
    });
    // config path - 显示配置文件路径
    config
        .command('path')
        .description('Show configuration file path')
        .action(() => {
        const configManager = new ConfigManager();
        console.log(configManager.getConfigPath());
    });
}
