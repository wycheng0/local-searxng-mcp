#!/bin/bash

# MCP Dev Debugger 打包脚本

set -e

echo "🚀 开始打包 MCP Dev Debugger..."

# 清理旧的构建
npm run clean

# 安装依赖
echo "📦 安装依赖..."
npm install

# 构建
echo "🔨 构建项目..."
npm run build

# 确保 CLI 可执行
chmod +x dist/cli/index.js

# 打包为 npm 包
echo "📦 创建 npm 包..."
npm pack

echo "✅ 打包完成!"
echo ""
echo "📋 安装方式:"
echo "  1. 本地安装: npm install -g mcp-dev-debugger-1.0.0.tgz"
echo "  2. 发布后: npm install -g mcp-dev-debugger"
echo ""
echo "🧪 测试安装:"
echo "  mcp-dev --help"
