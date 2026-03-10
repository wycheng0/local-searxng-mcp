import { TestSuiteResult, TestResult } from '../types/index.js';
export declare class ConsoleReporter {
    private indent;
    /**
     * 打印测试套件开始
     */
    printHeader(name: string): void;
    /**
     * 打印测试结果摘要
     */
    printSummary(result: TestSuiteResult): void;
    /**
     * 打印单个测试结果
     */
    printTestResult(result: TestResult): void;
    /**
     * 打印步骤结果
     */
    private printStepResult;
    /**
     * 打印断言结果
     */
    private printAssertionResult;
}
//# sourceMappingURL=ConsoleReporter.d.ts.map