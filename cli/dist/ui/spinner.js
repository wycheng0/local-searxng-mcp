/**
 * 加载动画组件
 */
import ora from 'ora';
/**
 * Spinner 加载动画
 */
export class Spinner {
    ora;
    theme;
    constructor(theme) {
        this.theme = theme;
        this.ora = ora({
            text: '',
            spinner: 'dots',
            color: 'cyan',
        });
    }
    /**
     * 启动 spinner
     */
    start(message) {
        this.ora.start(this.theme.info(message));
        return this;
    }
    /**
     * 更新消息
     */
    update(message) {
        this.ora.text = this.theme.info(message);
    }
    /**
     * 停止 spinner
     */
    stop() {
        this.ora.stop();
    }
    /**
     * 成功停止
     */
    succeed(message) {
        this.ora.succeed(message ? this.theme.success(message) : undefined);
    }
    /**
     * 失败停止
     */
    fail(message) {
        this.ora.fail(message ? this.theme.error(message) : undefined);
    }
}
/**
 * 创建 spinner 实例
 */
export function createSpinner(theme) {
    return new Spinner(theme);
}
