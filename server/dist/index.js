"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const http_1 = __importDefault(require("http"));
const socket_io_1 = require("socket.io");
const cors_1 = __importDefault(require("cors"));
const env_1 = require("./config/env");
const user_routes_1 = __importDefault(require("./routes/user.routes"));
const conversation_routes_1 = __importDefault(require("./routes/conversation.routes"));
const socket_1 = require("./socket");
const app = (0, express_1.default)();
const server = http_1.default.createServer(app);
const allowedOrigins = [
    "http://localhost:3000",
    "http://localhost:3001",
    env_1.ENV.FRONTEND_URL,
];
app.use((0, cors_1.default)({ origin: allowedOrigins, credentials: true }));
app.use(express_1.default.json());
app.use("/api/users", user_routes_1.default);
app.use("/api/conversations", conversation_routes_1.default);
app.get("/health", (_, res) => res.status(200).json({ status: "OK" }));
const io = new socket_io_1.Server(server, {
    cors: {
        origin: allowedOrigins,
        methods: ["GET", "POST"],
    },
});
(0, socket_1.initializeSocket)(io);
server.listen(env_1.ENV.PORT, () => console.log(`Server running on port ${env_1.ENV.PORT}`));
//# sourceMappingURL=index.js.map