/**
 * 聚合根基类
 *
 * 所有聚合根需要继承的基类，提供通用能力：
 * - ID 管理
 * - 序列化支持
 * - 软删除支持
 */
export declare abstract class AggregateRoot {
    /** 聚合根唯一标识 */
    abstract readonly id: string;
    /** 创建时间 */
    abstract readonly createdAt: Date;
    /** 更新时间 */
    protected abstract _updatedAt: Date;
    /** 是否已删除 */
    protected abstract _deleted: boolean;
    /** 获取更新时间 */
    get updatedAt(): Date;
    /** 获取删除状态 */
    get isDeleted(): boolean;
    /** 标记为已删除（软删除） */
    protected markDeleted(): void;
    /** 更新时间戳 */
    protected touch(): void;
    /**
     * 序列化为 JSON 对象
     * 子类需要实现此方法
     */
    abstract toJSON(): Record<string, unknown>;
}
//# sourceMappingURL=aggregate-root.d.ts.map