export interface TestConfig {
    version: string;
    name: string;
    description?: string;
    config: ServerConfig;
    variables?: Record<string, any>;
    tests: TestCase[];
}
export interface ServerConfig {
    transport: 'stdio' | 'http';
    timeout?: number;
    stdio?: StdioConfig;
    http?: HttpConfig;
}
export interface StdioConfig {
    command: string;
    args?: string[];
    cwd?: string;
    env?: Record<string, string>;
}
export interface HttpConfig {
    baseUrl: string;
    headers?: Record<string, string>;
}
export interface TestCase {
    name: string;
    id: string;
    description?: string;
    tool?: string;
    input?: Record<string, any>;
    assertions?: Assertion[];
    steps?: TestStep[];
}
export interface TestStep {
    name: string;
    tool: string;
    input: Record<string, any>;
    capture?: Record<string, string>;
    assertions?: Assertion[];
}
export type AssertionType = 'status' | 'jsonPath' | 'regex' | 'schema' | 'contains' | 'exists' | 'custom';
export type AssertionOperator = 'equals' | 'exists' | 'contains' | 'matches' | 'greaterThan' | 'lessThan' | 'lengthGreaterThan' | 'lengthLessThan' | 'typeOf';
export interface Assertion {
    type: AssertionType;
    path?: string;
    expected?: any;
    operator?: AssertionOperator;
    pattern?: string;
    schema?: string | object;
    script?: string;
}
export interface MCPTool {
    name: string;
    description?: string;
    inputSchema?: any;
}
export interface MCPResponse {
    content: Array<{
        type: string;
        text?: string;
    }>;
    isError?: boolean;
    structuredContent?: any;
}
export interface TestResult {
    id: string;
    name: string;
    status: 'passed' | 'failed' | 'skipped';
    duration: number;
    steps?: StepResult[];
    assertions?: AssertionResult[];
    error?: string;
    captured?: Record<string, any>;
}
export interface StepResult {
    name: string;
    status: 'passed' | 'failed' | 'skipped';
    duration: number;
    assertions?: AssertionResult[];
    error?: string;
    captured?: Record<string, any>;
}
export interface AssertionResult {
    type: string;
    status: 'passed' | 'failed';
    path?: string;
    expected?: any;
    actual?: any;
    message?: string;
}
export interface TestSuiteResult {
    summary: {
        total: number;
        passed: number;
        failed: number;
        skipped: number;
        duration: number;
    };
    tests: TestResult[];
}
export interface RunOptions {
    transport?: string;
    filter?: string;
    tag?: string[];
    reporter?: string;
    output?: string;
    parallel?: number;
    watch?: boolean;
}
export interface InitOptions {
    template?: string;
    server?: string;
}
//# sourceMappingURL=index.d.ts.map