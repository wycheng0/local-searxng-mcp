/**
 * 表格输出组件
 */
import type { Theme } from './theme';
export interface TableColumn {
    key: string;
    header: string;
    width?: number;
}
/**
 * 表格渲染器
 */
export declare class TableRenderer {
    private theme;
    constructor(theme: Theme);
    /**
     * 渲染表格
     */
    render(columns: TableColumn[], rows: Record<string, string>[]): string;
    /**
     * 渲染简单表格（无表头）
     */
    renderSimple(headers: string[], rows: string[][]): string;
    /**
     * 渲染键值对列表
     */
    renderKeyValue(data: Record<string, string | number | boolean>): string;
}
/**
 * 创建表格渲染器
 */
export declare function createTableRenderer(theme: Theme): TableRenderer;
