export declare function savePushSubscription(userId: string, sub: {
    endpoint: string;
    keys: {
        p256dh: string;
        auth: string;
    };
}): Promise<{
    id: string;
    userId: string;
    endpoint: string;
    p256dh: string;
    auth: string;
    createdAt: Date;
}>;
export declare function sendPushToUser(userId: string, payload: {
    title: string;
    body: string;
    icon?: string;
    url?: string;
}): Promise<void>;
//# sourceMappingURL=push.service.d.ts.map