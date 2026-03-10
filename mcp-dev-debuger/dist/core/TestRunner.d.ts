import { TestConfig, TestCase, TestResult, TestSuiteResult } from '../types/index.js';
export interface TestRunnerOptions {
    transport?: 'stdio' | 'http';
    filter?: string;
    parallel?: number;
    onTestStart?: (test: TestCase) => void;
    onTestEnd?: (result: TestResult) => void;
    onStep?: (testId: string, stepName: string, status: string) => void;
}
export declare class TestRunner {
    private config;
    private options;
    private assertionEngine;
    private chainExecutor;
    constructor(config: TestConfig, options?: TestRunnerOptions);
    /**
     * 运行所有测试
     */
    run(): Promise<TestSuiteResult>;
    /**
     * 运行单个测试
     */
    private runTest;
    /**
     * 运行单工具测试
     */
    private runSingleToolTest;
    /**
     * 创建 MCP 客户端
     */
    private createClient;
    /**
     * 带超时的调用
     */
    private callWithTimeout;
}
//# sourceMappingURL=TestRunner.d.ts.map