#!/usr/bin/env node
/**
 * Test MCP Server
 *
 * 一个简单的 MCP 服务器，用于测试 MCP Dev Debugger。
 * 包含各种类型的工具，支持 stdio 和 HTTP 传输。
 */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import express from "express";
import { z } from "zod";
// ===== 常量和类型 =====
const VERSION = "1.0.0";
// 内存中的模拟数据库
const mockDatabase = {
    users: [
        { id: "1", name: "Alice", email: "alice@example.com", age: 28, active: true },
        { id: "2", name: "Bob", email: "bob@example.com", age: 34, active: true },
        { id: "3", name: "Charlie", email: "charlie@example.com", age: 22, active: false },
        { id: "4", name: "Diana", email: "diana@example.com", age: 31, active: true },
        { id: "5", name: "Eve", email: "eve@example.com", age: 27, active: true },
    ],
    items: [
        { id: "item1", name: "Laptop", price: 999.99, category: "electronics" },
        { id: "item2", name: "Book", price: 19.99, category: "books" },
        { id: "item3", name: "Coffee Mug", price: 12.50, category: "kitchen" },
        { id: "item4", name: "Headphones", price: 199.99, category: "electronics" },
        { id: "item5", name: "Notebook", price: 5.99, category: "office" },
    ]
};
// ===== Zod Schemas =====
const EchoInputSchema = z.object({
    message: z.string().min(1).max(1000).describe("要回显的消息"),
    uppercase: z.boolean().default(false).describe("是否转为大写"),
    repeat: z.number().int().min(1).max(10).default(1).describe("重复次数")
}).strict();
const CalculatorInputSchema = z.object({
    operation: z.enum(["add", "subtract", "multiply", "divide"]).describe("运算类型"),
    a: z.number().describe("第一个操作数"),
    b: z.number().describe("第二个操作数"),
    precision: z.number().int().min(0).max(10).default(2).describe("结果精度（小数位数）")
}).strict();
const ListUsersInputSchema = z.object({
    limit: z.number().int().min(1).max(100).default(20).describe("返回数量限制"),
    offset: z.number().int().min(0).default(0).describe("分页偏移量"),
    active_only: z.boolean().default(false).describe("仅返回活跃用户"),
    search: z.string().optional().describe("搜索关键词（匹配名称）"),
    response_format: z.enum(["json", "markdown"]).default("json").describe("响应格式")
}).strict();
const GetUserInputSchema = z.object({
    user_id: z.string().describe("用户 ID"),
    response_format: z.enum(["json", "markdown"]).default("json").describe("响应格式")
}).strict();
const CreateUserInputSchema = z.object({
    name: z.string().min(1).max(100).describe("用户名称"),
    email: z.string().email().describe("用户邮箱"),
    age: z.number().int().min(0).max(150).optional().describe("年龄"),
    response_format: z.enum(["json", "markdown"]).default("json").describe("响应格式")
}).strict();
const RandomDelayInputSchema = z.object({
    min_delay: z.number().int().min(0).max(10000).default(100).describe("最小延迟（毫秒）"),
    max_delay: z.number().int().min(0).max(30000).default(1000).describe("最大延迟（毫秒）"),
    should_fail: z.boolean().default(false).describe("是否模拟失败"),
    fail_rate: z.number().min(0).max(1).default(0.1).describe("失败概率（0-1）")
}).strict();
const GenerateDataInputSchema = z.object({
    type: z.enum(["users", "items", "mixed"]).describe("数据类型"),
    count: z.number().int().min(1).max(100).default(10).describe("生成数量"),
    include_metadata: z.boolean().default(true).describe("是否包含元数据")
}).strict();
const ValidateInputSchema = z.object({
    data: z.record(z.any()).describe("要验证的数据对象"),
    required_fields: z.array(z.string()).default([]).describe("必填字段列表"),
    field_types: z.record(z.enum(["string", "number", "boolean", "array", "object"])).optional().describe("字段类型要求")
}).strict();
// ===== 工具实现 =====
const server = new McpServer({
    name: "test-mcp-server",
    version: VERSION
});
// 1. Echo 工具 - 简单的回显
server.registerTool("echo", {
    title: "Echo Message",
    description: `回显输入的消息，支持大小写转换和重复。

Args:
  - message: 要回显的消息
  - uppercase: 是否转为大写（默认 false）
  - repeat: 重复次数 1-10（默认 1）

Returns:
  {
    "original": string,      // 原始消息
    "processed": string,     // 处理后的消息
    "repeated": string,      // 重复后的消息
    "char_count": number,    // 字符数
    "word_count": number     // 单词数
  }`,
    inputSchema: EchoInputSchema,
    annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false
    }
}, async (params) => {
    let processed = params.message;
    if (params.uppercase) {
        processed = processed.toUpperCase();
    }
    const repeated = Array(params.repeat).fill(processed).join(" ");
    const result = {
        original: params.message,
        processed,
        repeated,
        char_count: params.message.length,
        word_count: params.message.split(/\s+/).filter(w => w.length > 0).length
    };
    return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        structuredContent: result
    };
});
// 2. 计算器工具
server.registerTool("calculator", {
    title: "Calculator",
    description: `执行基本的数学运算。

Args:
  - operation: 运算类型（add/subtract/multiply/divide）
  - a: 第一个操作数
  - b: 第二个操作数
  - precision: 结果精度，0-10 位小数（默认 2）

Returns:
  {
    "operation": string,     // 运算类型
    "a": number,            // 操作数 A
    "b": number,            // 操作数 B
    "result": number,       // 计算结果
    "formatted": string     // 格式化后的结果
  }

Error:
  - 除零错误会返回错误信息`,
    inputSchema: CalculatorInputSchema,
    annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false
    }
}, async (params) => {
    if (params.operation === "divide" && params.b === 0) {
        return {
            content: [{
                    type: "text",
                    text: JSON.stringify({ error: "Cannot divide by zero" }, null, 2)
                }],
            isError: true
        };
    }
    let result;
    switch (params.operation) {
        case "add":
            result = params.a + params.b;
            break;
        case "subtract":
            result = params.a - params.b;
            break;
        case "multiply":
            result = params.a * params.b;
            break;
        case "divide":
            result = params.a / params.b;
            break;
        default: result = 0;
    }
    const output = {
        operation: params.operation,
        a: params.a,
        b: params.b,
        result: Number(result.toFixed(params.precision)),
        formatted: `${params.a} ${getOperator(params.operation)} ${params.b} = ${result.toFixed(params.precision)}`
    };
    return {
        content: [{ type: "text", text: JSON.stringify(output, null, 2) }],
        structuredContent: output
    };
});
// 3. 列出用户
server.registerTool("list_users", {
    title: "List Users",
    description: `列出系统中的用户，支持分页和过滤。

Args:
  - limit: 返回数量限制 1-100（默认 20）
  - offset: 分页偏移量（默认 0）
  - active_only: 仅返回活跃用户（默认 false）
  - search: 搜索关键词（可选，匹配名称）
  - response_format: 响应格式 json/markdown（默认 json）

Returns:
  {
    "total": number,           // 总用户数
    "count": number,          // 本次返回数量
    "offset": number,         // 当前偏移量
    "users": [...],           // 用户列表
    "has_more": boolean,      // 是否还有更多
    "next_offset": number     // 下一页偏移量（如有）
  }`,
    inputSchema: ListUsersInputSchema,
    annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false
    }
}, async (params) => {
    let users = [...mockDatabase.users];
    // 过滤活跃用户
    if (params.active_only) {
        users = users.filter(u => u.active);
    }
    // 搜索过滤
    if (params.search) {
        const searchLower = params.search.toLowerCase();
        users = users.filter(u => u.name.toLowerCase().includes(searchLower) ||
            u.email.toLowerCase().includes(searchLower));
    }
    const total = users.length;
    const paginatedUsers = users.slice(params.offset, params.offset + params.limit);
    const hasMore = total > params.offset + paginatedUsers.length;
    const output = {
        total,
        count: paginatedUsers.length,
        offset: params.offset,
        users: paginatedUsers,
        has_more: hasMore,
        ...(hasMore ? { next_offset: params.offset + paginatedUsers.length } : {})
    };
    if (params.response_format === "markdown") {
        const lines = [
            `# Users (${total} total, showing ${paginatedUsers.length})`,
            "",
            "| ID | Name | Email | Age | Status |",
            "|---|---|---|---|---|",
            ...paginatedUsers.map(u => `| ${u.id} | ${u.name} | ${u.email} | ${u.age} | ${u.active ? "✓ Active" : "✗ Inactive"} |`),
            "",
            hasMore ? `*More results available. Use offset=${params.offset + paginatedUsers.length} to see next page.*` : ""
        ];
        return {
            content: [{ type: "text", text: lines.join("\n") }],
            structuredContent: output
        };
    }
    return {
        content: [{ type: "text", text: JSON.stringify(output, null, 2) }],
        structuredContent: output
    };
});
// 4. 获取单个用户
server.registerTool("get_user", {
    title: "Get User",
    description: `根据 ID 获取单个用户信息。

Args:
  - user_id: 用户 ID
  - response_format: 响应格式 json/markdown（默认 json）

Returns:
  用户对象或错误信息（用户不存在时）`,
    inputSchema: GetUserInputSchema,
    annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false
    }
}, async (params) => {
    const user = mockDatabase.users.find(u => u.id === params.user_id);
    if (!user) {
        return {
            content: [{
                    type: "text",
                    text: JSON.stringify({ error: `User with ID '${params.user_id}' not found` }, null, 2)
                }],
            isError: true
        };
    }
    if (params.response_format === "markdown") {
        const lines = [
            `# User: ${user.name}`,
            "",
            `- **ID**: ${user.id}`,
            `- **Email**: ${user.email}`,
            `- **Age**: ${user.age}`,
            `- **Status**: ${user.active ? "✓ Active" : "✗ Inactive"}`
        ];
        return {
            content: [{ type: "text", text: lines.join("\n") }],
            structuredContent: user
        };
    }
    return {
        content: [{ type: "text", text: JSON.stringify(user, null, 2) }],
        structuredContent: user
    };
});
// 5. 创建用户（模拟）
server.registerTool("create_user", {
    title: "Create User",
    description: `创建新用户（模拟操作，数据仅在内存中）。

Args:
  - name: 用户名称（1-100 字符）
  - email: 用户邮箱（必须有效）
  - age: 年龄（可选，0-150）
  - response_format: 响应格式 json/markdown（默认 json）

Returns:
  新创建的用户对象

Error:
  - 邮箱已存在时返回错误`,
    inputSchema: CreateUserInputSchema,
    annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: false
    }
}, async (params) => {
    // 检查邮箱是否已存在
    const existing = mockDatabase.users.find(u => u.email === params.email);
    if (existing) {
        return {
            content: [{
                    type: "text",
                    text: JSON.stringify({ error: `Email '${params.email}' already exists` }, null, 2)
                }],
            isError: true
        };
    }
    const newUser = {
        id: String(mockDatabase.users.length + 1),
        name: params.name,
        email: params.email,
        age: params.age ?? 0,
        active: true
    };
    mockDatabase.users.push(newUser);
    const output = {
        message: "User created successfully",
        user: newUser
    };
    if (params.response_format === "markdown") {
        const lines = [
            `# User Created`,
            "",
            `- **ID**: ${newUser.id}`,
            `- **Name**: ${newUser.name}`,
            `- **Email**: ${newUser.email}`,
            `- **Age**: ${newUser.age ?? "N/A"}`,
            `- **Status**: ✓ Active`
        ];
        return {
            content: [{ type: "text", text: lines.join("\n") }],
            structuredContent: output
        };
    }
    return {
        content: [{ type: "text", text: JSON.stringify(output, null, 2) }],
        structuredContent: output
    };
});
// 6. 随机延迟工具（测试超时和重试）
server.registerTool("random_delay", {
    title: "Random Delay",
    description: `模拟随机延迟的响应，用于测试超时处理。

Args:
  - min_delay: 最小延迟毫秒（默认 100）
  - max_delay: 最大延迟毫秒（默认 1000）
  - should_fail: 是否模拟失败（默认 false）
  - fail_rate: 失败概率 0-1（默认 0.1）

Returns:
  {
    "actual_delay": number,    // 实际延迟时间
    "status": string,          // 成功或失败
    "message": string         // 状态消息
  }`,
    inputSchema: RandomDelayInputSchema,
    annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false
    }
}, async (params) => {
    const delay = Math.floor(Math.random() * (params.max_delay - params.min_delay + 1)) + params.min_delay;
    await new Promise(resolve => setTimeout(resolve, delay));
    const shouldFail = params.should_fail || Math.random() < params.fail_rate;
    if (shouldFail) {
        return {
            content: [{
                    type: "text",
                    text: JSON.stringify({
                        actual_delay: delay,
                        status: "failed",
                        message: "Simulated random failure"
                    }, null, 2)
                }],
            isError: true
        };
    }
    const output = {
        actual_delay: delay,
        status: "success",
        message: `Completed after ${delay}ms`
    };
    return {
        content: [{ type: "text", text: JSON.stringify(output, null, 2) }],
        structuredContent: output
    };
});
// 7. 生成数据工具
server.registerTool("generate_data", {
    title: "Generate Test Data",
    description: `生成测试数据。

Args:
  - type: 数据类型（users/items/mixed）
  - count: 生成数量 1-100（默认 10）
  - include_metadata: 是否包含元数据（默认 true）

Returns:
  {
    "type": string,
    "count": number,
    "data": [...],
    "metadata": { ... }  // 如果 include_metadata=true
  }`,
    inputSchema: GenerateDataInputSchema,
    annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: false
    }
}, async (params) => {
    const generateUser = (index) => ({
        id: `user_${index}`,
        name: `User ${index}`,
        email: `user${index}@example.com`,
        age: Math.floor(Math.random() * 50) + 18,
        active: Math.random() > 0.3
    });
    const generateItem = (index) => ({
        id: `item_${index}`,
        name: `Item ${index}`,
        price: Number((Math.random() * 1000).toFixed(2)),
        category: ["electronics", "books", "kitchen", "office"][Math.floor(Math.random() * 4)]
    });
    let data = [];
    if (params.type === "users") {
        data = Array.from({ length: params.count }, (_, i) => generateUser(i + 1));
    }
    else if (params.type === "items") {
        data = Array.from({ length: params.count }, (_, i) => generateItem(i + 1));
    }
    else {
        const half = Math.floor(params.count / 2);
        data = [
            ...Array.from({ length: half }, (_, i) => generateUser(i + 1)),
            ...Array.from({ length: params.count - half }, (_, i) => generateItem(i + 1))
        ];
    }
    const output = {
        type: params.type,
        count: data.length,
        data
    };
    if (params.include_metadata) {
        output.metadata = {
            generated_at: new Date().toISOString(),
            server_version: VERSION,
            data_types: params.type === "mixed" ? ["users", "items"] : [params.type]
        };
    }
    return {
        content: [{ type: "text", text: JSON.stringify(output, null, 2) }],
        structuredContent: output
    };
});
// 8. 输入验证工具
server.registerTool("validate_input", {
    title: "Validate Input",
    description: `验证输入数据是否符合要求。

Args:
  - data: 要验证的数据对象
  - required_fields: 必填字段列表
  - field_types: 字段类型要求

Returns:
  {
    "valid": boolean,
    "errors": [...],           // 验证错误列表
    "warnings": [...],         // 警告列表
    "validated_data": { ... }  // 验证后的数据
  }`,
    inputSchema: ValidateInputSchema,
    annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false
    }
}, async (params) => {
    const errors = [];
    const warnings = [];
    // 检查必填字段
    for (const field of params.required_fields) {
        if (!(field in params.data) || params.data[field] === null || params.data[field] === undefined) {
            errors.push(`Missing required field: '${field}'`);
        }
    }
    // 检查字段类型
    if (params.field_types) {
        for (const [field, expectedType] of Object.entries(params.field_types)) {
            if (field in params.data) {
                const value = params.data[field];
                const actualType = Array.isArray(value) ? "array" : typeof value;
                if (actualType !== expectedType) {
                    errors.push(`Field '${field}' should be ${expectedType}, got ${actualType}`);
                }
            }
        }
    }
    // 额外验证规则
    for (const [key, value] of Object.entries(params.data)) {
        if (typeof value === "string" && value.length > 1000) {
            warnings.push(`Field '${key}' is very long (${value.length} characters)`);
        }
        if (typeof value === "number" && (value < 0 || value > 1000000)) {
            warnings.push(`Field '${key}' has unusual numeric value: ${value}`);
        }
    }
    const output = {
        valid: errors.length === 0,
        errors,
        warnings,
        validated_data: params.data
    };
    return {
        content: [{ type: "text", text: JSON.stringify(output, null, 2) }],
        structuredContent: output
    };
});
// 9. 获取服务器信息
server.registerTool("get_server_info", {
    title: "Get Server Info",
    description: `获取服务器信息和状态。

Returns:
  {
    "name": string,
    "version": string,
    "tools_count": number,
    "database_stats": {
      "users": number,
      "items": number
    },
    "uptime": number  // 运行时间（秒）
  }`,
    inputSchema: z.object({}).strict(),
    annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false
    }
}, async () => {
    const output = {
        name: "test-mcp-server",
        version: VERSION,
        tools_count: 9,
        database_stats: {
            users: mockDatabase.users.length,
            items: mockDatabase.items.length
        },
        uptime: process.uptime()
    };
    return {
        content: [{ type: "text", text: JSON.stringify(output, null, 2) }],
        structuredContent: output
    };
});
// ===== 辅助函数 =====
function getOperator(operation) {
    switch (operation) {
        case "add": return "+";
        case "subtract": return "-";
        case "multiply": return "×";
        case "divide": return "÷";
        default: return "?";
    }
}
// ===== 启动服务器 =====
async function runStdio() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error(`Test MCP Server v${VERSION} running via stdio`);
}
async function runHTTP() {
    const app = express();
    app.use(express.json());
    app.post('/mcp', async (req, res) => {
        const transport = new StreamableHTTPServerTransport({
            sessionIdGenerator: undefined,
            enableJsonResponse: true
        });
        res.on('close', () => transport.close());
        await server.connect(transport);
        await transport.handleRequest(req, res, req.body);
    });
    const port = parseInt(process.env.PORT || '3000');
    app.listen(port, '127.0.0.1', () => {
        console.error(`Test MCP Server v${VERSION} running on http://127.0.0.1:${port}/mcp`);
    });
}
// 主入口
const transport = process.env.TRANSPORT || 'stdio';
if (transport === 'http') {
    runHTTP().catch(error => {
        console.error("Server error:", error);
        process.exit(1);
    });
}
else {
    runStdio().catch(error => {
        console.error("Server error:", error);
        process.exit(1);
    });
}
//# sourceMappingURL=index.js.map