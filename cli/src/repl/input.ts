/**
 * 输入处理器
 */

import * as readline from 'readline'

/**
 * 输入处理器
 */
export class InputHandler {
  private rl: readline.Interface | null = null

  /**
   * 初始化 readline
   */
  private getRL(): readline.Interface {
    if (!this.rl) {
      this.rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
      })
    }
    return this.rl
  }

  /**
   * 读取一行输入
   */
  async readLine(prompt: string): Promise<string> {
    return new Promise((resolve) => {
      const rl = this.getRL()
      rl.question(prompt, (answer) => {
        resolve(answer)
      })
    })
  }

  /**
   * 读取多行输入（以空行结束）
   */
  async readMultiline(prompt: string): Promise<string> {
    const lines: string[] = []
    console.log(prompt)
    console.log('(Enter empty line to finish)')

    while (true) {
      const line = await this.readLine('')
      if (!line.trim()) {
        break
      }
      lines.push(line)
    }

    return lines.join('\n')
  }

  /**
   * 关闭 readline
   */
  close(): void {
    if (this.rl) {
      this.rl.close()
      this.rl = null
    }
  }
}

/**
 * 创建输入处理器
 */
export function createInputHandler(): InputHandler {
  return new InputHandler()
}
