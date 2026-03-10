/**
 * UI 主题配置
 */
export interface Theme {
    primary: (str: string) => string;
    secondary: (str: string) => string;
    success: (str: string) => string;
    error: (str: string) => string;
    warning: (str: string) => string;
    info: (str: string) => string;
    user: (str: string) => string;
    assistant: (str: string) => string;
    system: (str: string) => string;
    bold: (str: string) => string;
    dim: (str: string) => string;
    italic: (str: string) => string;
    symbols: {
        pointer: string;
        check: string;
        cross: string;
        arrow: string;
        bullet: string;
    };
}
/**
 * 默认主题
 */
export declare const defaultTheme: Theme;
/**
 * 无颜色主题（用于日志输出）
 */
export declare const noColorTheme: Theme;
/**
 * 创建主题
 */
export declare function createTheme(colorMode?: 'dark' | 'light' | 'none'): Theme;
