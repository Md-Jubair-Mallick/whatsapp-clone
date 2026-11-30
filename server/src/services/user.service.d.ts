interface SyncUserInput {
    clerkId: string;
    email: string;
    username?: string;
    avatarUrl?: string;
}
export declare function upsertUser({ clerkId, email, username, avatarUrl }: SyncUserInput): Promise<{
    id: string;
    clerkId: string;
    email: string;
    username: string;
    avatarUrl: string | null;
    about: string | null;
    isOnline: boolean;
    lastSeen: Date;
    createdAt: Date;
}>;
export declare function searchUsers(query: string, currentUserId?: string): Promise<{
    about: string | null;
    avatarUrl: string | null;
    email: string;
    id: string;
    isOnline: boolean;
    username: string;
}[]>;
export {};
//# sourceMappingURL=user.service.d.ts.map