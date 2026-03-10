import { TestStep, StepResult } from '../types/index.js';
import { MCPClient } from '../mcp/MCPClient.js';
export declare class ChainExecutor {
    private assertionEngine;
    constructor();
    /**
     * 执行链式测试步骤
     */
    execute(steps: TestStep[], client: MCPClient, baseVariables?: Record<string, any>, timeout?: number): Promise<{
        results: StepResult[];
        captured: Record<string, any>;
    }>;
    /**
     * 执行单个步骤
     */
    private executeStep;
    /**
     * 带超时的调用
     */
    private callWithTimeout;
}
//# sourceMappingURL=ChainExecutor.d.ts.map