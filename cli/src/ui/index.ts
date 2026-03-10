/**
 * UI 模块导出
 */

export { createTheme, defaultTheme, noColorTheme } from './theme'
export type { Theme } from './theme'

export { Spinner, createSpinner } from './spinner'
export type { SpinnerController } from './spinner'

export { TableRenderer, createTableRenderer } from './table'
export type { TableColumn } from './table'

export { StreamRenderer, createUIComponents } from './render'
export type { UIComponents } from './render'

// 便捷工厂函数
import { createTheme } from './theme'
import { createSpinner } from './spinner'
import { createUIComponents } from './render'

export function createUI(colorMode: 'dark' | 'light' | 'none' = 'dark') {
  const theme = createTheme(colorMode)
  const spinner = (message: string) => createSpinner(theme).start(message)
  return createUIComponents(theme, spinner)
}
