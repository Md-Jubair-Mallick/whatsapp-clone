import express from "express";
import http from "http";
import { Server } from "socket.io";
import cors from "cors";
import { ENV } from "./config/env";
import userRoutes from "./routes/user.routes";
import conversationRoutes from "./routes/conversation.routes";
import { initializeSocket } from "./socket";

const app = express();
const server = http.createServer(app);

const allowedOrigins = [
  "http://localhost:3000",
  "http://localhost:3001",
  ENV.FRONTEND_URL,
];

app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json());

app.use("/api/users", userRoutes);
app.use("/api/conversations", conversationRoutes);
app.get("/health", (_, res) => res.status(200).json({ status: "OK" }));

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST"],
  },
});

initializeSocket(io);

server.listen(ENV.PORT, () => console.log(`Server running on port ${ENV.PORT}`));
