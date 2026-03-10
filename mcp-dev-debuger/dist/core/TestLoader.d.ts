import { TestConfig } from '../types/index.js';
export declare class TestLoader {
    /**
     * 从 YAML 文件加载测试配置
     */
    loadFromFile(filePath: string): Promise<TestConfig>;
    /**
     * 解析 YAML 内容
     */
    parse(content: string): TestConfig;
    /**
     * 验证单个测试用例
     */
    private validateTestCase;
    /**
     * 验证配置文件语法（不检查值）
     */
    validateFile(filePath: string): Promise<{
        valid: boolean;
        errors: string[];
    }>;
}
//# sourceMappingURL=TestLoader.d.ts.map