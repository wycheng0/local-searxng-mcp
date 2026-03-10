/**
 * 从 MCP 响应中提取结构化数据
 */
export function extractResponseData(response) {
    // 优先使用 structuredContent
    if (response.structuredContent !== undefined) {
        return response.structuredContent;
    }
    // 从 content 中提取文本并尝试解析 JSON
    if (response.content && response.content.length > 0) {
        const textContent = response.content
            .filter(c => c.type === 'text' && c.text)
            .map(c => c.text)
            .join('');
        if (textContent) {
            try {
                return JSON.parse(textContent);
            }
            catch {
                return textContent;
            }
        }
    }
    return null;
}
/**
 * 获取响应文本内容
 */
export function getResponseText(response) {
    if (!response.content)
        return '';
    return response.content
        .filter(c => c.type === 'text' && c.text)
        .map(c => c.text)
        .join('\n');
}
/**
 * 根据 JSON Path 提取值
 * 支持简单的点号路径，如: $.users[0].name
 */
export function getValueByPath(data, path) {
    if (!path || path === '$')
        return data;
    // 移除开头的 $.
    const cleanPath = path.startsWith('$.') ? path.slice(2) : path;
    const parts = cleanPath.split('.');
    let current = data;
    for (const part of parts) {
        if (current === null || current === undefined) {
            return undefined;
        }
        // 处理数组索引，如 users[0]
        const arrayMatch = part.match(/^(.+)\[(\d+)\]$/);
        if (arrayMatch) {
            const key = arrayMatch[1];
            const index = parseInt(arrayMatch[2], 10);
            current = current[key];
            if (Array.isArray(current)) {
                current = current[index];
            }
            else {
                return undefined;
            }
        }
        else {
            current = current[part];
        }
    }
    return current;
}
/**
 * 模板字符串替换
 * 支持 ${variable} 和 ${jsonPath} 语法
 */
export function renderTemplate(template, variables) {
    // 如果是非字符串类型，直接返回
    if (typeof template !== 'string') {
        return template;
    }
    // 替换 ${variableName} 和 ${jsonPath}
    return template.replace(/\$\{([^}]+)\}/g, (match, path) => {
        const value = getValueByPath(variables, path);
        if (value === undefined) {
            return match;
        }
        return String(value);
    });
}
/**
 * 深度渲染对象中的所有模板
 */
export function renderObjectTemplate(obj, variables) {
    if (obj === null || obj === undefined) {
        return obj;
    }
    if (typeof obj === 'string') {
        const rendered = renderTemplate(obj, variables);
        // Check if this was a simple template variable like ${var} (not ${var}text)
        const isSimpleTemplate = /^\$\{[^}]+\}$/.test(obj);
        if (isSimpleTemplate) {
            // Extract variable name and check original type
            const varName = obj.slice(2, -1); // Remove ${ and }
            const originalValue = getValueByPath(variables, varName);
            // Preserve original type if it's a number, otherwise keep as string
            if (typeof originalValue === 'number') {
                const num = Number(rendered);
                if (!isNaN(num) && rendered.trim() !== '') {
                    return num;
                }
            }
        }
        return rendered;
    }
    if (Array.isArray(obj)) {
        return obj.map(item => renderObjectTemplate(item, variables));
    }
    if (typeof obj === 'object') {
        const result = {};
        for (const [key, value] of Object.entries(obj)) {
            result[key] = renderObjectTemplate(value, variables);
        }
        return result;
    }
    return obj;
}
/**
 * 格式化持续时间
 */
export function formatDuration(ms) {
    if (ms < 1000) {
        return `${ms}ms`;
    }
    return `${(ms / 1000).toFixed(2)}s`;
}
/**
 * 检查值是否匹配操作符条件
 */
export function checkOperator(actual, operator, expected) {
    switch (operator) {
        case 'equals':
            return actual === expected;
        case 'exists':
            return actual !== undefined;
        case 'contains':
            if (typeof actual === 'string') {
                return actual.includes(String(expected));
            }
            if (Array.isArray(actual)) {
                return actual.includes(expected);
            }
            return false;
        case 'matches':
            if (typeof actual === 'string' && typeof expected === 'string') {
                const regex = new RegExp(expected);
                return regex.test(actual);
            }
            return false;
        case 'greaterThan':
            return typeof actual === 'number' && actual > expected;
        case 'lessThan':
            return typeof actual === 'number' && actual < expected;
        case 'lengthGreaterThan':
            if (typeof actual === 'string' || Array.isArray(actual)) {
                return actual.length > expected;
            }
            return false;
        case 'lengthLessThan':
            if (typeof actual === 'string' || Array.isArray(actual)) {
                return actual.length < expected;
            }
            return false;
        case 'typeOf':
            if (expected === 'array') {
                return Array.isArray(actual);
            }
            return typeof actual === expected;
        default:
            return actual === expected;
    }
}
//# sourceMappingURL=helpers.js.map