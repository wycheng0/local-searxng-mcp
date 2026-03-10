import { AssertionEngine } from './AssertionEngine.js';
import { renderObjectTemplate, extractResponseData, getValueByPath } from '../utils/helpers.js';
// Helper function to render assertion expected values with variables
function renderAssertionExpected(assertion, variables) {
    return {
        ...assertion,
        expected: renderObjectTemplate(assertion.expected, variables),
        pattern: renderObjectTemplate(assertion.pattern, variables)
    };
}
export class ChainExecutor {
    assertionEngine;
    constructor() {
        this.assertionEngine = new AssertionEngine();
    }
    /**
     * 执行链式测试步骤
     */
    async execute(steps, client, baseVariables = {}, timeout = 30000) {
        const results = [];
        const captured = { ...baseVariables };
        for (const step of steps) {
            const stepResult = await this.executeStep(step, client, captured, timeout);
            results.push(stepResult);
            // 如果有断言失败，停止执行
            if (stepResult.status === 'failed') {
                break;
            }
        }
        return { results, captured };
    }
    /**
     * 执行单个步骤
     */
    async executeStep(step, client, variables, timeout) {
        const startTime = Date.now();
        try {
            // 渲染模板
            const input = renderObjectTemplate(step.input, variables);
            // 调用工具（带超时）
            const response = await this.callWithTimeout(() => client.callTool(step.tool, input), timeout);
            const duration = Date.now() - startTime;
            const data = extractResponseData(response);
            // 捕获变量
            const stepCaptured = {};
            if (step.capture) {
                for (const [varName, jsonPath] of Object.entries(step.capture)) {
                    const value = getValueByPath(data, jsonPath);
                    stepCaptured[varName] = value;
                    variables[varName] = value; // 更新全局变量
                }
            }
            // 执行断言
            const assertions = step.assertions || [];
            if (assertions.length === 0) {
                // 如果没有断言，默认检查是否成功
                assertions.push({ type: 'status', expected: 'success' });
            }
            // 渲染断言中的变量
            const renderedAssertions = assertions.map(a => renderAssertionExpected(a, variables));
            const assertionResults = await Promise.all(renderedAssertions.map(a => this.assertionEngine.executeAssertion(a, response)));
            const failedAssertions = assertionResults.filter(r => r.status === 'failed');
            return {
                name: step.name,
                status: failedAssertions.length > 0 ? 'failed' : 'passed',
                duration,
                assertions: assertionResults,
                captured: stepCaptured
            };
        }
        catch (error) {
            const duration = Date.now() - startTime;
            return {
                name: step.name,
                status: 'failed',
                duration,
                error: error instanceof Error ? error.message : String(error)
            };
        }
    }
    /**
     * 带超时的调用
     */
    async callWithTimeout(fn, timeoutMs) {
        return Promise.race([
            fn(),
            new Promise((_, reject) => {
                setTimeout(() => {
                    reject(new Error(`Timeout after ${timeoutMs}ms`));
                }, timeoutMs);
            })
        ]);
    }
}
//# sourceMappingURL=ChainExecutor.js.map