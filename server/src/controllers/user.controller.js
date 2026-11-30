"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.syncUserController = syncUserController;
exports.searchUsersController = searchUsersController;
exports.subscribePushController = subscribePushController;
const user_service_1 = require("../services/user.service");
const push_service_1 = require("../services/push.service");
async function syncUserController(req, res) {
    const { clerkId, email, username, avatarUrl } = req.body;
    if (!clerkId || !email) {
        return res.status(400).json({ error: "clerkId and email are required" });
    }
    try {
        const user = await (0, user_service_1.upsertUser)({ clerkId, email, username, avatarUrl });
        return res.status(200).json(user);
    }
    catch (error) {
        console.error("User sync error:", error);
        return res.status(500).json({ error: "Failed to sync user" });
    }
}
async function searchUsersController(req, res) {
    const query = req.query.query || "";
    const currentUserId = req.query.currentUserId;
    if (!query.trim()) {
        return res.status(200).json([]);
    }
    try {
        const users = await (0, user_service_1.searchUsers)(query.trim(), currentUserId);
        return res.status(200).json(users);
    }
    catch (error) {
        console.error("User search error:", error);
        return res.status(500).json({ error: "Failed to search users" });
    }
}
async function subscribePushController(req, res) {
    const { userId, subscription } = req.body;
    if (!userId || !subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) {
        return res.status(400).json({ error: "userId and valid push subscription are required" });
    }
    try {
        await (0, push_service_1.savePushSubscription)(userId, subscription);
        return res.status(200).json({ success: true });
    }
    catch (error) {
        console.error("Failed to save push subscription:", error);
        return res.status(500).json({ error: "Failed to save push subscription" });
    }
}
//# sourceMappingURL=user.controller.js.map