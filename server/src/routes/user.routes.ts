import { Router } from "express";
import { searchUsersController, subscribePushController, syncUserController } from "../controllers/user.controller";

const router = Router();

router.post("/sync", syncUserController);
router.get("/search", searchUsersController);
router.post("/push-subscribe", subscribePushController);

export default router;
