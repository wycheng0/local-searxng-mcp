import { Elysia } from 'elysia';
import type { ApplicationContainer } from 'zeta-core';
/**
 * 创建 HTTP 触发器路由
 */
export declare function createHttpRoutes(app: ApplicationContainer): Elysia<"/api/v1", {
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
    api: {
        v1: {
            health: {
                get: {
                    body: unknown;
                    params: {};
                    query: unknown;
                    headers: unknown;
                    response: {
                        200: {
                            status: string;
                            timestamp: string;
                        };
                    };
                };
            };
        };
    };
} & {
    api: {
        v1: {
            providers: {
                get: {
                    body: unknown;
                    params: {};
                    query: unknown;
                    headers: unknown;
                    response: {
                        200: {
                            providers: {
                                name: string;
                                models: string[];
                                isAvailable: boolean;
                            }[];
                        };
                    };
                };
            };
        };
    };
} & {
    api: {
        v1: {
            providers: {
                models: {
                    get: {
                        body: unknown;
                        params: {};
                        query: unknown;
                        headers: unknown;
                        response: {
                            200: {
                                models: import("zeta-core").ModelInfo[];
                            };
                        };
                    };
                };
            };
        };
    };
} & {
    api: {
        v1: {
            conversations: {
                post: {
                    body: {
                        provider?: string | undefined;
                        model?: string | undefined;
                        systemPrompt?: string | undefined;
                    };
                    params: {};
                    query: unknown;
                    headers: unknown;
                    response: {
                        200: {
                            id: string;
                            provider: string;
                            model: string;
                            createdAt: string;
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
    };
} & {
    api: {
        v1: {
            conversations: {
                ":id": {
                    get: {
                        body: unknown;
                        params: {
                            id: string;
                        };
                        query: unknown;
                        headers: unknown;
                        response: {
                            200: {
                                messages: {
                                    id: string;
                                    role: string;
                                    content: string;
                                    createdAt: Date;
                                }[];
                                completions: {
                                    id: string;
                                    model: string;
                                    provider: string;
                                    status: string;
                                    createdAt: Date;
                                }[];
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
        };
    };
} & {
    api: {
        v1: {
            conversations: {
                ":id": {
                    delete: {
                        body: unknown;
                        params: {
                            id: string;
                        };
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
        };
    };
} & {
    api: {
        v1: {
            chat: {
                post: {
                    body: {
                        temperature?: number | undefined;
                        maxTokens?: number | undefined;
                        conversationId: string;
                        message: string;
                    };
                    params: {};
                    query: unknown;
                    headers: unknown;
                    response: {
                        200: {
                            conversationId: string;
                            messageId: string;
                            content: string;
                            toolCalls: import("zeta-core").ToolCall[] | undefined;
                            usage: import("zeta-core").TokenUsage;
                            finishReason: string;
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
    };
} & {
    api: {
        v1: {
            chat: {
                stream: {
                    post: {
                        body: {
                            temperature?: number | undefined;
                            maxTokens?: number | undefined;
                            conversationId: string;
                            message: string;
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
        };
    };
} & {
    api: {
        v1: {
            conversations: {
                ":id": {
                    model: {
                        put: {
                            body: {
                                provider: string;
                                model: string;
                            };
                            params: {
                                id: string;
                            };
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
