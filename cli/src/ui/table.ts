/**
 * 表格输出组件
 */

import Table from 'cli-table3'
import type { Theme } from './theme'

export interface TableColumn {
  key: string
  header: string
  width?: number
}

/**
 * 表格渲染器
 */
export class TableRenderer {
  private theme: Theme

  constructor(theme: Theme) {
    this.theme = theme
  }

  /**
   * 渲染表格
   */
  render(
    columns: TableColumn[],
    rows: Record<string, string>[]
  ): string {
    const table = new Table({
      head: columns.map((col) => this.theme.bold(col.header)),
      style: {
        head: [],
        border: ['dim'],
      },
      colWidths: columns.map((col) => col.width ?? null),
      wordWrap: true,
    })

    for (const row of rows) {
      table.push(
        columns.map((col) => row[col.key] ?? '')
      )
    }

    return table.toString()
  }

  /**
   * 渲染简单表格（无表头）
   */
  renderSimple(
    headers: string[],
    rows: string[][]
  ): string {
    const table = new Table({
      head: headers.map((h) => this.theme.bold(h)),
      style: {
        head: [],
        border: ['dim'],
      },
    })

    for (const row of rows) {
      table.push(row)
    }

    return table.toString()
  }

  /**
   * 渲染键值对列表
   */
  renderKeyValue(
    data: Record<string, string | number | boolean>
  ): string {
    const table = new Table({
      style: {
        border: ['dim'],
      },
    })

    for (const [key, value] of Object.entries(data)) {
      table.push([
        this.theme.primary(key),
        String(value),
      ])
    }

    return table.toString()
  }
}

/**
 * 创建表格渲染器
 */
export function createTableRenderer(theme: Theme): TableRenderer {
  return new TableRenderer(theme)
}
