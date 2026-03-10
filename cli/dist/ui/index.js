/**
 * UI 模块导出
 */
export { createTheme, defaultTheme, noColorTheme } from './theme';
export { Spinner, createSpinner } from './spinner';
export { TableRenderer, createTableRenderer } from './table';
export { StreamRenderer, createUIComponents } from './render';
// 便捷工厂函数
import { createTheme } from './theme';
import { createSpinner } from './spinner';
import { createUIComponents } from './render';
export function createUI(colorMode = 'dark') {
    const theme = createTheme(colorMode);
    const spinner = (message) => createSpinner(theme).start(message);
    return createUIComponents(theme, spinner);
}
