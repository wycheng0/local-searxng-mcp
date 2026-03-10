#!/usr/bin/env node
import { Command } from 'commander';
import { TestLoader } from '../core/TestLoader.js';
import { TestRunner } from '../core/TestRunner.js';
import { ConsoleReporter } from '../reporters/ConsoleReporter.js';
import * as fs from 'fs/promises';
import * as path from 'path';
const program = new Command();
program
    .name('mcp-dev')
    .description('MCP Server Debugger and Integration Testing Tool')
    .version('1.0.0');
// Run command
program
    .command('run')
    .description('Run MCP server tests')
    .argument('[test-file]', 'Test configuration file', 'mcp-test.yaml')
    .option('-t, --transport <type>', 'Transport protocol (stdio|http)')
    .option('-f, --filter <pattern>', 'Filter tests by name pattern')
    .option('-r, --reporter <type>', 'Reporter type (console|json)', 'console')
    .option('-o, --output <path>', 'Output file for test results')
    .action(async (testFile, options) => {
    const reporter = new ConsoleReporter();
    const loader = new TestLoader();
    try {
        // 加载测试配置
        const config = await loader.loadFromFile(testFile);
        reporter.printHeader(config.name);
        console.log(chalk.gray(`Config: ${testFile}`));
        console.log(chalk.gray(`Transport: ${options.transport || config.config.transport}\n`));
        // 创建测试运行器
        const runner = new TestRunner(config, {
            transport: options.transport,
            filter: options.filter,
            onTestStart: (test) => {
                // 可选：显示测试开始
            },
            onTestEnd: (result) => {
                reporter.printTestResult(result);
            }
        });
        // 运行测试
        const results = await runner.run();
        // 打印摘要
        reporter.printSummary(results);
        // 保存到文件（如果指定了输出）
        if (options.output) {
            await fs.writeFile(options.output, JSON.stringify(results, null, 2), 'utf-8');
            console.log(chalk.green(`Results saved to ${options.output}`));
        }
        // 如果有失败的测试，返回非零退出码
        process.exit(results.summary.failed > 0 ? 1 : 0);
    }
    catch (error) {
        console.error(chalk.red(`Error: ${error instanceof Error ? error.message : String(error)}`));
        process.exit(1);
    }
});
// Validate command
program
    .command('validate')
    .description('Validate test configuration file')
    .argument('<test-file>', 'Test configuration file to validate')
    .action(async (testFile) => {
    const loader = new TestLoader();
    const { valid, errors } = await loader.validateFile(testFile);
    if (valid) {
        console.log(chalk.green('✓ Configuration is valid'));
        process.exit(0);
    }
    else {
        console.log(chalk.red('✗ Configuration has errors:'));
        errors.forEach(e => console.log(chalk.red(`  - ${e}`)));
        process.exit(1);
    }
});
// Init command
program
    .command('init')
    .description('Initialize a new test project')
    .argument('[project-name]', 'Project directory name', 'mcp-tests')
    .option('-s, --server <path>', 'MCP server path or command')
    .action(async (projectName, options) => {
    const projectPath = path.resolve(projectName);
    try {
        // 创建目录
        await fs.mkdir(projectPath, { recursive: true });
        // 创建示例测试文件
        const exampleConfig = generateExampleConfig(options.server);
        await fs.writeFile(path.join(projectPath, 'mcp-test.yaml'), exampleConfig, 'utf-8');
        // 创建 README
        const readme = generateReadme(projectName);
        await fs.writeFile(path.join(projectPath, 'README.md'), readme, 'utf-8');
        console.log(chalk.green(`✓ Created test project: ${projectPath}`));
        console.log(chalk.gray('\nNext steps:'));
        console.log(chalk.gray(`  cd ${projectName}`));
        console.log(chalk.gray('  mcp-dev run'));
    }
    catch (error) {
        console.error(chalk.red(`Error: ${error instanceof Error ? error.message : String(error)}`));
        process.exit(1);
    }
});
// 生成示例配置
function generateExampleConfig(serverPath) {
    const command = serverPath || 'node server.js';
    const args = command.split(' ').slice(1);
    return `version: "1.0"
name: "My MCP Server Tests"
description: "Test suite for MCP server"

config:
  transport: stdio
  stdio:
    command: "${command.split(' ')[0]}"
    args: [${args.map(a => `"${a}"`).join(', ')}]
  timeout: 30000

variables:
  test_message: "Hello MCP"

tests:
  - name: "Test Echo"
    id: "test_echo"
    tool: "echo"
    input:
      message: "\${test_message}"
    assertions:
      - type: "status"
        expected: "success"
      - type: "jsonPath"
        path: "$.original"
        expected: "\${test_message}"

  - name: "Test Calculator"
    id: "test_calc"
    tool: "calculator"
    input:
      operation: "add"
      a: 10
      b: 20
    assertions:
      - type: "jsonPath"
        path: "$.result"
        expected: 30
`;
}
// 生成 README
function generateReadme(projectName) {
    return `# ${projectName}

MCP Server Integration Tests

## Quick Start

\`\`\`bash
# Run tests
mcp-dev run

# Run with filter
mcp-dev run --filter "echo"

# Validate config
mcp-dev validate mcp-test.yaml
\`\`\`

## Configuration

Edit \`mcp-test.yaml\` to customize your tests.

See documentation for more details.
`;
}
// Import chalk for CLI
import chalk from 'chalk';
program.parse();
//# sourceMappingURL=index.js.map