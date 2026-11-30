import { Router } from "express";
import { searchUsersController, syncUserController } from "../controllers/user.controller";

const router = Router();

router.post("/sync", syncUserController);
router.get("/search", searchUsersController);

export default router;
