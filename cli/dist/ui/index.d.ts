/**
 * UI 模块导出
 */
export { createTheme, defaultTheme, noColorTheme } from './theme';
export type { Theme } from './theme';
export { Spinner, createSpinner } from './spinner';
export type { SpinnerController } from './spinner';
export { TableRenderer, createTableRenderer } from './table';
export type { TableColumn } from './table';
export { StreamRenderer, createUIComponents } from './render';
export type { UIComponents } from './render';
export declare function createUI(colorMode?: 'dark' | 'light' | 'none'): import("./render").UIComponents;
