import { Assertion, AssertionResult, MCPResponse } from '../types/index.js';
export declare class AssertionEngine {
    /**
     * 执行单个断言
     */
    executeAssertion(assertion: Assertion, response: MCPResponse): Promise<AssertionResult>;
    /**
     * 检查调用状态
     */
    private checkStatus;
    /**
     * 检查 JSON Path
     */
    private checkJsonPath;
    /**
     * 检查正则表达式
     */
    private checkRegex;
    /**
     * 检查包含关系
     */
    private checkContains;
    /**
     * 检查字段是否存在
     */
    private checkExists;
    /**
     * 检查 JSON Schema
     * 简化版本，实际应该使用 ajv 等库
     */
    private checkSchema;
    /**
     * 自定义断言
     */
    private checkCustom;
}
//# sourceMappingURL=AssertionEngine.d.ts.map