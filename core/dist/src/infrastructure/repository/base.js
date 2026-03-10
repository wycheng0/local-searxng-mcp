"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RepositoryBase = void 0;
/**
 * 仓储基类
 *
 * 提供通用的仓储方法实现：
 * - findByUserId: 按用户ID查找
 * - countByUserId: 统计用户资源数量
 * - saveAll: 批量保存
 *
 * 子类只需实现抽象方法：
 * - findById: 按ID查找
 * - save: 保存单个实体
 * - delete: 删除实体
 *
 * @param T 聚合根类型
 */
class RepositoryBase {
    /**
     * 根据用户 ID 查找实体列表
     *
     * 默认实现通过遍历用户索引来查找。
     * 子类可以覆盖以提供更高效的实现。
     */
    async findByUserId(userId, options) {
        const entities = await this.findAllByUserId(userId);
        return this.applyQueryOptions(entities, options);
    }
    /**
     * 统计用户拥有的实体数量
     *
     * 默认实现通过遍历用户索引来统计。
     * 子类可以覆盖以提供更高效的实现。
     */
    async countByUserId(userId, includeDeleted) {
        const entityIds = await this.findIdsByUserId(userId);
        if (includeDeleted) {
            return entityIds.size;
        }
        let count = 0;
        for (const id of entityIds) {
            const entity = await this.findById(id);
            if (entity && !entity.isDeleted) {
                count++;
            }
        }
        return count;
    }
    /**
     * 批量保存实体
     */
    async saveAll(entities) {
        const savedEntities = [];
        for (const entity of entities) {
            const saved = await this.save(entity);
            savedEntities.push(saved);
        }
        return savedEntities;
    }
    // ============ 公共辅助方法 ============
    /**
     * 根据用户 ID 查找所有实体（内部使用）
     */
    async findAllByUserId(userId) {
        const ids = await this.findIdsByUserId(userId);
        return this.findAllByIds(ids);
    }
    /**
     * 应用查询选项（排序和分页）
     */
    applyQueryOptions(entities, options) {
        // 过滤已删除
        let filtered = entities;
        if (!options?.includeDeleted) {
            filtered = entities.filter((e) => !e.isDeleted);
        }
        // 排序
        const orderBy = options?.orderBy ?? 'updatedAt';
        const direction = options?.orderDirection ?? 'desc';
        filtered.sort((a, b) => {
            const aTime = orderBy === 'createdAt' ? a.createdAt.getTime() : a.updatedAt.getTime();
            const bTime = orderBy === 'createdAt' ? b.createdAt.getTime() : b.updatedAt.getTime();
            return direction === 'asc' ? aTime - bTime : bTime - aTime;
        });
        // 分页
        const offset = options?.offset ?? 0;
        const limit = options?.limit;
        return limit !== undefined
            ? filtered.slice(offset, offset + limit)
            : filtered.slice(offset);
    }
}
exports.RepositoryBase = RepositoryBase;
//# sourceMappingURL=base.js.map