import { Elysia } from 'elysia';
import type { ApplicationContainer } from 'zeta-core';
/**
 * Telegram 触发器配置
 */
export interface TelegramConfig {
    bot_token: string;
    webhook_url?: string;
    allowed_chat_ids?: number[];
}
/**
 * Telegram 触发器
 *
 * 处理 Telegram Bot Webhook 事件
 */
export declare function createTelegramTrigger(app: ApplicationContainer, config: TelegramConfig): Elysia<"/telegram", {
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
    telegram: {
        webhook: {
            post: {
                body: any;
                params: {};
                query: unknown;
                headers: unknown;
                response: {
                    200: {
                        success: boolean;
                        error: string;
                    } | {
                        success: boolean;
                        error?: undefined;
                    };
                };
            };
        };
    };
} & {
    telegram: {
        setWebhook: {
            post: {
                body: unknown;
                params: {};
                query: unknown;
                headers: unknown;
                response: {};
            };
        };
    };
} & {
    telegram: {
        deleteWebhook: {
            post: {
                body: unknown;
                params: {};
                query: unknown;
                headers: unknown;
                response: {};
            };
        };
    };
} & {
    telegram: {
        stream: {
            post: {
                body: {
                    message: string;
                    chatId: string;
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
