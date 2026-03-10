import { MCPResponse } from '../types/index.js';
/**
 * 从 MCP 响应中提取结构化数据
 */
export declare function extractResponseData(response: MCPResponse): any;
/**
 * 获取响应文本内容
 */
export declare function getResponseText(response: MCPResponse): string;
/**
 * 根据 JSON Path 提取值
 * 支持简单的点号路径，如: $.users[0].name
 */
export declare function getValueByPath(data: any, path: string): any;
/**
 * 模板字符串替换
 * 支持 ${variable} 和 ${jsonPath} 语法
 */
export declare function renderTemplate(template: string | number | boolean | any, variables: Record<string, any>): any;
/**
 * 深度渲染对象中的所有模板
 */
export declare function renderObjectTemplate(obj: any, variables: Record<string, any>): any;
/**
 * 格式化持续时间
 */
export declare function formatDuration(ms: number): string;
/**
 * 检查值是否匹配操作符条件
 */
export declare function checkOperator(actual: any, operator: string, expected: any): boolean;
//# sourceMappingURL=helpers.d.ts.map