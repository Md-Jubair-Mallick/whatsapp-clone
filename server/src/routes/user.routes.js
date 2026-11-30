"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const user_controller_1 = require("../controllers/user.controller");
const router = (0, express_1.Router)();
router.post("/sync", user_controller_1.syncUserController);
router.get("/search", user_controller_1.searchUsersController);
router.post("/push-subscribe", user_controller_1.subscribePushController);
exports.default = router;
//# sourceMappingURL=user.routes.js.map