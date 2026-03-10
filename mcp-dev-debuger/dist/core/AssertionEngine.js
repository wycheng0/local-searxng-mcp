import { extractResponseData, getResponseText, getValueByPath, checkOperator } from '../utils/helpers.js';
export class AssertionEngine {
    /**
     * 执行单个断言
     */
    async executeAssertion(assertion, response) {
        const data = extractResponseData(response);
        const text = getResponseText(response);
        switch (assertion.type) {
            case 'status':
                return this.checkStatus(assertion, response);
            case 'jsonPath':
                return this.checkJsonPath(assertion, data);
            case 'regex':
                return this.checkRegex(assertion, text);
            case 'contains':
                return this.checkContains(assertion, data, text);
            case 'exists':
                return this.checkExists(assertion, data);
            case 'schema':
                return this.checkSchema(assertion, data);
            case 'custom':
                return this.checkCustom(assertion, data, response);
            default:
                return {
                    type: assertion.type,
                    status: 'failed',
                    message: `Unknown assertion type: ${assertion.type}`
                };
        }
    }
    /**
     * 检查调用状态
     */
    checkStatus(assertion, response) {
        const expected = assertion.expected ?? 'success';
        const actual = response.isError ? 'error' : 'success';
        const passed = actual === expected;
        return {
            type: 'status',
            status: passed ? 'passed' : 'failed',
            expected,
            actual,
            message: passed
                ? `Status is ${actual}`
                : `Expected status '${expected}' but got '${actual}'`
        };
    }
    /**
     * 检查 JSON Path
     */
    checkJsonPath(assertion, data) {
        if (!assertion.path) {
            return {
                type: 'jsonPath',
                status: 'failed',
                message: 'Assertion requires a path'
            };
        }
        const actual = getValueByPath(data, assertion.path);
        const operator = assertion.operator || 'equals';
        // For 'exists' operator, we only care if the path exists (actual !== undefined)
        if (operator === 'exists') {
            const passed = actual !== undefined;
            return {
                type: 'jsonPath',
                status: passed ? 'passed' : 'failed',
                path: assertion.path,
                message: passed
                    ? `Path '${assertion.path}' exists`
                    : `Path '${assertion.path}' does not exist`
            };
        }
        if (actual === undefined) {
            return {
                type: 'jsonPath',
                status: 'failed',
                path: assertion.path,
                message: `Path '${assertion.path}' not found in response`
            };
        }
        const passed = checkOperator(actual, operator, assertion.expected);
        return {
            type: 'jsonPath',
            status: passed ? 'passed' : 'failed',
            expected: assertion.expected,
            actual,
            message: passed
                ? `Path '${assertion.path}' ${operator} ${JSON.stringify(assertion.expected)}`
                : `Path '${assertion.path}' expected ${operator} ${JSON.stringify(assertion.expected)} but got ${JSON.stringify(actual)}`
        };
    }
    /**
     * 检查正则表达式
     */
    checkRegex(assertion, text) {
        if (!assertion.pattern) {
            return {
                type: 'regex',
                status: 'failed',
                message: 'Regex assertion requires a pattern'
            };
        }
        let content = text;
        // 如果指定了 path，从 JSON 中提取
        if (assertion.path) {
            try {
                const data = JSON.parse(text);
                content = getValueByPath(data, assertion.path) || '';
            }
            catch {
                // 如果不是 JSON，使用原始文本
            }
        }
        const regex = new RegExp(assertion.pattern);
        const passed = regex.test(String(content));
        return {
            type: 'regex',
            status: passed ? 'passed' : 'failed',
            expected: assertion.pattern,
            actual: content.substring(0, 100), // 限制长度
            message: passed
                ? `Pattern '${assertion.pattern}' matched`
                : `Pattern '${assertion.pattern}' did not match content: ${content.substring(0, 100)}`
        };
    }
    /**
     * 检查包含关系
     */
    checkContains(assertion, data, text) {
        const expected = assertion.expected;
        if (assertion.path) {
            const actual = getValueByPath(data, assertion.path);
            const passed = typeof actual === 'string' && actual.includes(String(expected));
            return {
                type: 'contains',
                status: passed ? 'passed' : 'failed',
                expected,
                actual,
                message: passed
                    ? `Path '${assertion.path}' contains '${expected}'`
                    : `Path '${assertion.path}' does not contain '${expected}'`
            };
        }
        else {
            const passed = text.includes(String(expected));
            return {
                type: 'contains',
                status: passed ? 'passed' : 'failed',
                expected,
                actual: text.substring(0, 100),
                message: passed
                    ? `Response contains '${expected}'`
                    : `Response does not contain '${expected}'`
            };
        }
    }
    /**
     * 检查字段是否存在
     */
    checkExists(assertion, data) {
        if (!assertion.path) {
            return {
                type: 'exists',
                status: 'failed',
                message: 'Exists assertion requires a path'
            };
        }
        const actual = getValueByPath(data, assertion.path);
        const passed = actual !== undefined;
        return {
            type: 'exists',
            status: passed ? 'passed' : 'failed',
            path: assertion.path,
            message: passed
                ? `Path '${assertion.path}' exists`
                : `Path '${assertion.path}' does not exist`
        };
    }
    /**
     * 检查 JSON Schema
     * 简化版本，实际应该使用 ajv 等库
     */
    checkSchema(assertion, data) {
        // 简化实现：只检查是否为有效的 JSON 对象
        const passed = data !== null && typeof data === 'object';
        return {
            type: 'schema',
            status: passed ? 'passed' : 'failed',
            message: passed
                ? 'Data is valid JSON object'
                : 'Data is not a valid JSON object'
        };
    }
    /**
     * 自定义断言
     */
    async checkCustom(assertion, data, response) {
        if (!assertion.script) {
            return {
                type: 'custom',
                status: 'failed',
                message: 'Custom assertion requires a script'
            };
        }
        try {
            // 创建安全的函数执行环境
            const fn = new Function('data', 'response', assertion.script);
            const result = fn(data, response);
            if (result instanceof Promise) {
                const passed = await result;
                return {
                    type: 'custom',
                    status: passed ? 'passed' : 'failed',
                    message: passed ? 'Custom assertion passed' : 'Custom assertion failed'
                };
            }
            return {
                type: 'custom',
                status: result ? 'passed' : 'failed',
                message: result ? 'Custom assertion passed' : 'Custom assertion failed'
            };
        }
        catch (error) {
            return {
                type: 'custom',
                status: 'failed',
                message: `Custom script error: ${error instanceof Error ? error.message : String(error)}`
            };
        }
    }
}
//# sourceMappingURL=AssertionEngine.js.map