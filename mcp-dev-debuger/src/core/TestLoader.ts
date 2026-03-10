import * as yaml from 'js-yaml';
import * as fs from 'fs/promises';
import * as path from 'path';
import { TestConfig, TestCase, ServerConfig } from '../types/index.js';

export class TestLoader {
  /**
   * 从 YAML 文件加载测试配置
   */
  async loadFromFile(filePath: string): Promise<TestConfig> {
    const absolutePath = path.resolve(filePath);
    
    try {
      const content = await fs.readFile(absolutePath, 'utf-8');
      return this.parse(content);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        throw new Error(`Test file not found: ${absolutePath}`);
      }
      throw new Error(`Failed to load test file: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * 解析 YAML 内容
   */
  parse(content: string): TestConfig {
    try {
      const parsed = yaml.load(content) as any;
      
      if (!parsed) {
        throw new Error('Empty test configuration');
      }

      // 基本验证
      if (!parsed.version) {
        throw new Error('Test configuration missing required field: version');
      }

      if (!parsed.name) {
        throw new Error('Test configuration missing required field: name');
      }

      if (!parsed.config) {
        throw new Error('Test configuration missing required field: config');
      }

      if (!parsed.tests || !Array.isArray(parsed.tests) || parsed.tests.length === 0) {
        throw new Error('Test configuration must have at least one test');
      }

      // 验证每个测试用例
      parsed.tests.forEach((test: any, index: number) => {
        this.validateTestCase(test, index);
      });

      return parsed as TestConfig;
    } catch (error) {
      if (error instanceof yaml.YAMLException) {
        throw new Error(`YAML parse error: ${error.message}`);
      }
      throw error;
    }
  }

  /**
   * 验证单个测试用例
   */
  private validateTestCase(test: any, index: number): void {
    if (!test.name) {
      throw new Error(`Test #${index + 1} missing required field: name`);
    }

    if (!test.id) {
      throw new Error(`Test '${test.name}' missing required field: id`);
    }

    // 检查是否有 tool 或 steps
    if (!test.tool && (!test.steps || test.steps.length === 0)) {
      throw new Error(`Test '${test.name}' must have either 'tool' or 'steps'`);
    }

    // 验证 steps
    if (test.steps) {
      test.steps.forEach((step: any, stepIndex: number) => {
        if (!step.name) {
          throw new Error(`Test '${test.name}' step #${stepIndex + 1} missing required field: name`);
        }
        if (!step.tool) {
          throw new Error(`Test '${test.name}' step '${step.name}' missing required field: tool`);
        }
      });
    }
  }

  /**
   * 验证配置文件语法（不检查值）
   */
  async validateFile(filePath: string): Promise<{ valid: boolean; errors: string[] }> {
    const errors: string[] = [];

    try {
      await this.loadFromFile(filePath);
      return { valid: true, errors: [] };
    } catch (error) {
      errors.push(error instanceof Error ? error.message : String(error));
      return { valid: false, errors };
    }
  }
}