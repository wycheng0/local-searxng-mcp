import { TestStep, StepResult, Assertion, MCPResponse } from '../types/index.js';
import { MCPClient } from '../mcp/MCPClient.js';
import { AssertionEngine } from './AssertionEngine.js';
import { renderObjectTemplate, extractResponseData, getValueByPath } from '../utils/helpers.js';

// Helper function to render assertion expected values with variables
function renderAssertionExpected(assertion: Assertion, variables: Record<string, any>): Assertion {
  return {
    ...assertion,
    expected: renderObjectTemplate(assertion.expected, variables),
    pattern: renderObjectTemplate(assertion.pattern, variables) as string | undefined
  };
}

export class ChainExecutor {
  private assertionEngine: AssertionEngine;

  constructor() {
    this.assertionEngine = new AssertionEngine();
  }

  /**
   * 执行链式测试步骤
   */
  async execute(
    steps: TestStep[],
    client: MCPClient,
    baseVariables: Record<string, any> = {},
    timeout: number = 30000
  ): Promise<{ results: StepResult[]; captured: Record<string, any> }> {
    const results: StepResult[] = [];
    const captured: Record<string, any> = { ...baseVariables };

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
  private async executeStep(
    step: TestStep,
    client: MCPClient,
    variables: Record<string, any>,
    timeout: number
  ): Promise<StepResult> {
    const startTime = Date.now();

    try {
      // 渲染模板
      const input = renderObjectTemplate(step.input, variables);

      // 调用工具（带超时）
      const response = await this.callWithTimeout(
        () => client.callTool(step.tool, input),
        timeout
      );

      const duration = Date.now() - startTime;
      const data = extractResponseData(response);

      // 捕获变量
      const stepCaptured: Record<string, any> = {};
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

      const assertionResults = await Promise.all(
        renderedAssertions.map(a => this.assertionEngine.executeAssertion(a, response))
      );

      const failedAssertions = assertionResults.filter(r => r.status === 'failed');

      return {
        name: step.name,
        status: failedAssertions.length > 0 ? 'failed' : 'passed',
        duration,
        assertions: assertionResults,
        captured: stepCaptured
      };
    } catch (error) {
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
  private async callWithTimeout<T>(
    fn: () => Promise<T>,
    timeoutMs: number
  ): Promise<T> {
    return Promise.race([
      fn(),
      new Promise<never>((_, reject) => {
        setTimeout(() => {
          reject(new Error(`Timeout after ${timeoutMs}ms`));
        }, timeoutMs);
      })
    ]);
  }
}