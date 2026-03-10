/**
 * UI 主题配置
 */
import pc from 'picocolors';
/**
 * 默认主题
 */
export const defaultTheme = {
    // 状态颜色
    primary: pc.cyan,
    secondary: pc.gray,
    success: pc.green,
    error: pc.red,
    warning: pc.yellow,
    info: pc.blue,
    // 角色颜色
    user: pc.green,
    assistant: pc.cyan,
    system: pc.yellow,
    // 样式
    bold: pc.bold,
    dim: pc.dim,
    italic: pc.italic,
    // 符号
    symbols: {
        pointer: '❯',
        check: '✓',
        cross: '✗',
        arrow: '→',
        bullet: '•',
    },
};
/**
 * 无颜色主题（用于日志输出）
 */
export const noColorTheme = {
    primary: (s) => s,
    secondary: (s) => s,
    success: (s) => s,
    error: (s) => s,
    warning: (s) => s,
    info: (s) => s,
    user: (s) => s,
    assistant: (s) => s,
    system: (s) => s,
    bold: (s) => s,
    dim: (s) => s,
    italic: (s) => s,
    symbols: {
        pointer: '>',
        check: '[OK]',
        cross: '[X]',
        arrow: '->',
        bullet: '*',
    },
};
/**
 * 创建主题
 */
export function createTheme(colorMode = 'dark') {
    if (colorMode === 'none') {
        return noColorTheme;
    }
    return defaultTheme;
}
