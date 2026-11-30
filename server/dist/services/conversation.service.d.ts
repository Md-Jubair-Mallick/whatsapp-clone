export declare function findUserConversations(userId: string): Promise<{
    id: string;
    isGroup: boolean;
    groupName: string | null;
    groupAvatar: string | null;
    updatedAt: Date;
    createdAt: Date;
    unreadCount: number;
    messages: {
        id: string;
        conversationId: string;
        senderId: string;
        content: string | null;
        mediaUrl: string | null;
        mediaType: string | null;
        status: string;
        isDeleted: boolean;
        deletedFor: string[];
        reactions: import("@prisma/client/runtime/library").JsonValue;
        replyToId: string | null;
        createdAt: Date;
    }[];
    participants: ({
        user: {
            about: string | null;
            avatarUrl: string | null;
            email: string;
            id: string;
            isOnline: boolean;
            lastSeen: Date;
            username: string;
        };
    } & {
        id: string;
        userId: string;
        conversationId: string;
        role: import(".prisma/client").$Enums.MemberRole;
        joinedAt: Date;
    })[];
}[]>;
export declare function findOrCreateDirectChat(currentUserId: string, targetUserId: string): Promise<{
    messages: {
        id: string;
        conversationId: string;
        senderId: string;
        content: string | null;
        mediaUrl: string | null;
        mediaType: string | null;
        status: string;
        isDeleted: boolean;
        deletedFor: string[];
        reactions: import("@prisma/client/runtime/library").JsonValue;
        replyToId: string | null;
        createdAt: Date;
    }[];
    participants: ({
        user: {
            about: string | null;
            avatarUrl: string | null;
            email: string;
            id: string;
            isOnline: boolean;
            lastSeen: Date;
            username: string;
        };
    } & {
        id: string;
        userId: string;
        conversationId: string;
        role: import(".prisma/client").$Enums.MemberRole;
        joinedAt: Date;
    })[];
} & {
    id: string;
    isGroup: boolean;
    groupName: string | null;
    groupAvatar: string | null;
    updatedAt: Date;
    createdAt: Date;
}>;
export declare function createGroupChat(creatorId: string, groupName: string, memberIds: string[], groupAvatar?: string): Promise<{
    messages: {
        id: string;
        conversationId: string;
        senderId: string;
        content: string | null;
        mediaUrl: string | null;
        mediaType: string | null;
        status: string;
        isDeleted: boolean;
        deletedFor: string[];
        reactions: import("@prisma/client/runtime/library").JsonValue;
        replyToId: string | null;
        createdAt: Date;
    }[];
    participants: ({
        user: {
            about: string | null;
            avatarUrl: string | null;
            email: string;
            id: string;
            isOnline: boolean;
            lastSeen: Date;
            username: string;
        };
    } & {
        id: string;
        userId: string;
        conversationId: string;
        role: import(".prisma/client").$Enums.MemberRole;
        joinedAt: Date;
    })[];
} & {
    id: string;
    isGroup: boolean;
    groupName: string | null;
    groupAvatar: string | null;
    updatedAt: Date;
    createdAt: Date;
}>;
export declare function findConversationMessages(conversationId: string, userId?: string): Promise<({
    replyTo: {
        content: string | null;
        id: string;
        isDeleted: boolean;
        mediaType: string | null;
        sender: {
            id: string;
            username: string;
        };
    } | null;
    sender: {
        avatarUrl: string | null;
        id: string;
        username: string;
    };
} & {
    id: string;
    conversationId: string;
    senderId: string;
    content: string | null;
    mediaUrl: string | null;
    mediaType: string | null;
    status: string;
    isDeleted: boolean;
    deletedFor: string[];
    reactions: import("@prisma/client/runtime/library").JsonValue;
    replyToId: string | null;
    createdAt: Date;
})[]>;
//# sourceMappingURL=conversation.service.d.ts.map