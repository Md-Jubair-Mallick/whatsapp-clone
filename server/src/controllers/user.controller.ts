import { Request, Response } from "express";
import { searchUsers, upsertUser } from "../services/user.service";

export async function syncUserController(req: Request, res: Response) {
  const { clerkId, email, username, avatarUrl } = req.body;

  if (!clerkId || !email) {
    return res.status(400).json({ error: "clerkId and email are required" });
  }

  try {
    const user = await upsertUser({ clerkId, email, username, avatarUrl });
    return res.status(200).json(user);
  } catch (error) {
    console.error("User sync error:", error);
    return res.status(500).json({ error: "Failed to sync user" });
  }
}

export async function searchUsersController(req: Request, res: Response) {
  const query = (req.query.query as string) || "";
  const currentUserId = req.query.currentUserId as string | undefined;

  if (!query.trim()) {
    return res.status(200).json([]);
  }

  try {
    const users = await searchUsers(query.trim(), currentUserId);
    return res.status(200).json(users);
  } catch (error) {
    console.error("User search error:", error);
    return res.status(500).json({ error: "Failed to search users" });
  }
}
