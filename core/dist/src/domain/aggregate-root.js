"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AggregateRoot = void 0;
/**
 * 聚合根基类
 *
 * 所有聚合根需要继承的基类，提供通用能力：
 * - ID 管理
 * - 序列化支持
 * - 软删除支持
 */
class AggregateRoot {
    /** 获取更新时间 */
    get updatedAt() {
        return this._updatedAt;
    }
    /** 获取删除状态 */
    get isDeleted() {
        return this._deleted;
    }
    /** 标记为已删除（软删除） */
    markDeleted() {
        this._deleted = true;
        this._updatedAt = new Date();
    }
    /** 更新时间戳 */
    touch() {
        this._updatedAt = new Date();
    }
}
exports.AggregateRoot = AggregateRoot;
//# sourceMappingURL=aggregate-root.js.map