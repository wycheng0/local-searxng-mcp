/**
 * 加载动画组件
 */

import ora, { type Ora } from 'ora'
import type { Theme } from './theme'

export interface SpinnerController {
  update(message: string): void
  stop(): void
  succeed(message?: string): void
  fail(message?: string): void
}

/**
 * Spinner 加载动画
 */
export class Spinner implements SpinnerController {
  private ora: Ora
  private theme: Theme

  constructor(theme: Theme) {
    this.theme = theme
    this.ora = ora({
      text: '',
      spinner: 'dots',
      color: 'cyan',
    })
  }

  /**
   * 启动 spinner
   */
  start(message: string): SpinnerController {
    this.ora.start(this.theme.info(message))
    return this
  }

  /**
   * 更新消息
   */
  update(message: string): void {
    this.ora.text = this.theme.info(message)
  }

  /**
   * 停止 spinner
   */
  stop(): void {
    this.ora.stop()
  }

  /**
   * 成功停止
   */
  succeed(message?: string): void {
    this.ora.succeed(message ? this.theme.success(message) : undefined)
  }

  /**
   * 失败停止
   */
  fail(message?: string): void {
    this.ora.fail(message ? this.theme.error(message) : undefined)
  }
}

/**
 * 创建 spinner 实例
 */
export function createSpinner(theme: Theme): Spinner {
  return new Spinner(theme)
}
