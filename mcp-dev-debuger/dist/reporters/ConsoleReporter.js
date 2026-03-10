import chalk from 'chalk';
import { formatDuration } from '../utils/helpers.js';
export class ConsoleReporter {
    indent = 0;
    /**
     * 打印测试套件开始
     */
    printHeader(name) {
        console.log(chalk.bold.blue(`\n${'='.repeat(60)}`));
        console.log(chalk.bold.blue(`  MCP Dev Debugger`));
        console.log(chalk.bold.blue(`${'='.repeat(60)}\n`));
        console.log(chalk.bold(`Test Suite: ${name}\n`));
    }
    /**
     * 打印测试结果摘要
     */
    printSummary(result) {
        const { total, passed, failed, skipped, duration } = result.summary;
        console.log(chalk.bold('\n' + '='.repeat(60)));
        console.log(chalk.bold('Results:'));
        console.log(`  Total: ${total}`);
        console.log(`  ${chalk.green('Passed:')} ${passed}`);
        if (failed > 0) {
            console.log(`  ${chalk.red('Failed:')} ${failed}`);
        }
        if (skipped > 0) {
            console.log(`  ${chalk.yellow('Skipped:')} ${skipped}`);
        }
        console.log(`  Duration: ${formatDuration(duration)}`);
        console.log(chalk.bold('='.repeat(60) + '\n'));
        // 打印失败的测试
        if (failed > 0) {
            console.log(chalk.red.bold('Failed Tests:'));
            result.tests
                .filter(t => t.status === 'failed')
                .forEach(t => {
                console.log(`  - ${chalk.red(t.name)}: ${t.error || 'Assertion failed'}`);
            });
            console.log();
        }
    }
    /**
     * 打印单个测试结果
     */
    printTestResult(result) {
        const icon = result.status === 'passed' ? chalk.green('✓') :
            result.status === 'failed' ? chalk.red('✗') : chalk.yellow('○');
        const duration = chalk.gray(`(${formatDuration(result.duration)})`);
        console.log(`${icon} ${result.name} ${duration}`);
        if (result.assertions) {
            this.indent += 2;
            result.assertions.forEach(a => this.printAssertionResult(a));
            this.indent -= 2;
        }
        if (result.steps) {
            this.indent += 2;
            result.steps.forEach(s => this.printStepResult(s));
            this.indent -= 2;
        }
        if (result.error) {
            console.log(chalk.red(`${' '.repeat(this.indent + 2)}Error: ${result.error}`));
        }
    }
    /**
     * 打印步骤结果
     */
    printStepResult(step) {
        const icon = step.status === 'passed' ? chalk.green('✓') :
            step.status === 'failed' ? chalk.red('✗') : chalk.yellow('○');
        const duration = chalk.gray(`(${formatDuration(step.duration)})`);
        console.log(`${' '.repeat(this.indent)}${icon} ${step.name} ${duration}`);
        if (step.assertions) {
            this.indent += 2;
            step.assertions.forEach(a => this.printAssertionResult(a));
            this.indent -= 2;
        }
        if (step.error) {
            console.log(chalk.red(`${' '.repeat(this.indent + 2)}Error: ${step.error}`));
        }
    }
    /**
     * 打印断言结果
     */
    printAssertionResult(assertion) {
        const icon = assertion.status === 'passed' ? chalk.green('✓') : chalk.red('✗');
        const type = chalk.gray(`[${assertion.type}]`);
        console.log(`${' '.repeat(this.indent)}${icon} ${type} ${assertion.message || ''}`);
        if (assertion.status === 'failed' && assertion.expected !== undefined) {
            console.log(chalk.gray(`${' '.repeat(this.indent + 2)}Expected: ${JSON.stringify(assertion.expected)}`));
            console.log(chalk.gray(`${' '.repeat(this.indent + 2)}Actual: ${JSON.stringify(assertion.actual)}`));
        }
    }
}
//# sourceMappingURL=ConsoleReporter.js.map