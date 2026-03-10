import { TestConfig, TestCase, TestResult, TestSuiteResult, Assertion } from '../types/index.js';
import { MCPClient } from '../mcp/MCPClient.js';
import { createStdioTransport } from '../mcp/StdioTransport.js';
import { createHTTPTransport } from '../mcp/HTTPTransport.js';
import { AssertionEngine } from './AssertionEngine.js';
import { ChainExecutor } from './ChainExecutor.js';
import { renderObjectTemplate, extractResponseData, formatDuration } from '../utils/helpers.js';

export interface TestRunnerOptions {
  transport?: 'stdio' | 'http';
  filter?: string;
  parallel?: number;
  onTestStart?: (test: TestCase) => void;
  onTestEnd?: (result: TestResult) => void;
  onStep?: (testId: string, stepName: string, status: string) => void;
}

export class TestRunner {
  private config: TestConfig;
  private options: TestRunnerOptions;
  private assertionEngine: AssertionEngine;
  private chainExecutor: ChainExecutor;

  constructor(config: TestConfig, options: TestRunnerOptions = {}) {
    this.config = config;
    this.options = options;
    this.assertionEngine = new AssertionEngine();
    this.chainExecutor = new ChainExecutor();
  }

  /**
   * 运行所有测试
   */
  async run(): Promise<TestSuiteResult> {
    const startTime = Date.now();
    
    // 创建 MCP 客户端
    const client = await this.createClient();

    try {
      // 连接服务器
      await client.connect();

      // 过滤测试
      let tests = this.config.tests;
      if (this.options.filter) {
        const filterRegex = new RegExp(this.options.filter, 'i');
        tests = tests.filter(t => filterRegex.test(t.name) || filterRegex.test(t.id));
      }

      const results: TestResult[] = [];

      // 串行执行测试（避免冲突）
      for (const test of tests) {
        const result = await this.runTest(test, client);
        results.push(result);
      }

      const endTime = Date.now();

      return {
        summary: {
          total: results.length,
          passed: results.filter(r => r.status === 'passed').length,
          failed: results.filter(r => r.status === 'failed').length,
          skipped: results.filter(r => r.status === 'skipped').length,
          duration: endTime - startTime
        },
        tests: results
      };
    } finally {
      await client.disconnect();
    }
  }

  /**
   * 运行单个测试
   */
  private async runTest(test: TestCase, client: MCPClient): Promise<TestResult> {
    this.options.onTestStart?.(test);
    
    const startTime = Date.now();
    const variables = this.config.variables || {};
    const timeout = this.config.config.timeout || 30000;

    try {
      // 检查工具是否存在
      if (test.tool && !client.hasTool(test.tool)) {
        const result: TestResult = {
          id: test.id,
          name: test.name,
          status: 'failed',
          duration: 0,
          error: `Tool '${test.tool}' not found on server`
        };
        this.options.onTestEnd?.(result);
        return result;
      }

      // 链式调用测试
      if (test.steps && test.steps.length > 0) {
        const { results, captured } = await this.chainExecutor.execute(
          test.steps,
          client,
          variables,
          timeout
        );

        const duration = Date.now() - startTime;
        const hasFailed = results.some(r => r.status === 'failed');

        const result: TestResult = {
          id: test.id,
          name: test.name,
          status: hasFailed ? 'failed' : 'passed',
          duration,
          steps: results,
          captured
        };

        this.options.onTestEnd?.(result);
        return result;
      }

      // 单工具测试
      if (test.tool) {
        return await this.runSingleToolTest(test, client, variables, timeout, startTime);
      }

      throw new Error('Test must have either tool or steps');
    } catch (error) {
      const duration = Date.now() - startTime;
      const result: TestResult = {
        id: test.id,
        name: test.name,
        status: 'failed',
        duration,
        error: error instanceof Error ? error.message : String(error)
      };
      this.options.onTestEnd?.(result);
      return result;
    }
  }

  /**
   * 运行单工具测试
   */
  private async runSingleToolTest(
    test: TestCase,
    client: MCPClient,
    variables: Record<string, any>,
    timeout: number,
    startTime: number
  ): Promise<TestResult> {
    // 渲染模板
    const input = renderObjectTemplate(test.input || {}, variables);

    // 调用工具
    const response = await this.callWithTimeout(
      () => client.callTool(test.tool!, input),
      timeout
    );

    const duration = Date.now() - startTime;

    // 执行断言
    const assertions = test.assertions || [];
    if (assertions.length === 0) {
      assertions.push({ type: 'status', expected: 'success' });
    }

    // 渲染断言中的变量
    const renderedAssertions = assertions.map(a => ({
      ...a,
      expected: renderObjectTemplate(a.expected, variables),
      pattern: renderObjectTemplate(a.pattern, variables) as string
    }));

    const assertionResults = await Promise.all(
      renderedAssertions.map(a => this.assertionEngine.executeAssertion(a, response))
    );

    const failedAssertions = assertionResults.filter(r => r.status === 'failed');

    const result: TestResult = {
      id: test.id,
      name: test.name,
      status: failedAssertions.length > 0 ? 'failed' : 'passed',
      duration,
      assertions: assertionResults
    };

    this.options.onTestEnd?.(result);
    return result;
  }

  /**
   * 创建 MCP 客户端
   */
  private async createClient(): Promise<MCPClient> {
    const transport = this.options.transport || this.config.config.transport;

    if (transport === 'stdio') {
      if (!this.config.config.stdio) {
        throw new Error('stdio transport configuration is required');
      }
      const transport = createStdioTransport(this.config.config.stdio);
      return new MCPClient(transport);
    } else if (transport === 'http') {
      if (!this.config.config.http) {
        throw new Error('http transport configuration is required');
      }
      const transport = createHTTPTransport(this.config.config.http);
      return new MCPClient(transport);
    }

    throw new Error(`Unsupported transport: ${transport}`);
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