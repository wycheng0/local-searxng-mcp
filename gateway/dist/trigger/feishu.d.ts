import { Elysia } from 'elysia';
import type { ApplicationContainer } from 'zeta-core';
/**
 * 飞书触发器配置
 */
export interface FeishuConfig {
    app_id: string;
    app_secret: string;
    verification_token: string;
    encrypt_key?: string;
}
/**
 * 飞书触发器
 *
 * 处理飞书机器人消息事件
 */
export declare function createFeishuTrigger(app: ApplicationContainer, config: FeishuConfig): Elysia<"/feishu", {
    decorator: {};
    store: {};
    derive: {};
    resolve: {};
}, {
    typebox: {};
    error: {};
}, {
    schema: {};
    standaloneSchema: {};
    macro: {};
    macroFn: {};
    parser: {};
    response: {};
}, {
    feishu: {
        webhook: {
            post: {
                body: any;
                params: {};
                query: unknown;
                headers: unknown;
                response: {
                    200: {
                        error: string;
                        challenge?: undefined;
                        success?: undefined;
                    } | {
                        challenge: string | undefined;
                        error?: undefined;
                        success?: undefined;
                    } | {
                        success: boolean;
                        error?: undefined;
                        challenge?: undefined;
                    };
                };
            };
        };
    };
} & {
    feishu: {
        event: {
            post: {
                body: any;
                params: {};
                query: unknown;
                headers: unknown;
                response: {
                    200: {
                        error: string;
                        success?: undefined;
                        response?: undefined;
                        conversationId?: undefined;
                    } | {
                        success: boolean;
                        error?: undefined;
                        response?: undefined;
                        conversationId?: undefined;
                    } | {
                        success: boolean;
                        response: string;
                        conversationId: string;
                        error?: undefined;
                    } | {
                        success: boolean;
                        error: string;
                        response?: undefined;
                        conversationId?: undefined;
                    };
                };
            };
        };
    };
} & {
    feishu: {
        stream: {
            post: {
                body: {
                    message: string;
                    openId: string;
                };
                params: {};
                query: unknown;
                headers: unknown;
                response: {
                    200: Response;
                    422: {
                        type: "validation";
                        on: string;
                        summary?: string | undefined;
                        message?: string | undefined;
                        found?: unknown;
                        property?: string | undefined;
                        expected?: string | undefined;
                    };
                };
            };
        };
    };
} & {
    feishu: {
        reset: {
            post: {
                body: {
                    openId: string;
                };
                params: {};
                query: unknown;
                headers: unknown;
                response: {
                    200: {
                        success: boolean;
                    };
                    422: {
                        type: "validation";
                        on: string;
                        summary?: string | undefined;
                        message?: string | undefined;
                        found?: unknown;
                        property?: string | undefined;
                        expected?: string | undefined;
                    };
                };
            };
        };
    };
}, {
    derive: {};
    resolve: {};
    schema: {};
    standaloneSchema: {};
    response: {};
}, {
    derive: {};
    resolve: {};
    schema: {};
    standaloneSchema: {};
    response: {};
}>;
