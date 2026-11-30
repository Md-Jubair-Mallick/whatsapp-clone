"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { io, Socket } from "socket.io-client";
import { useUser } from "@clerk/nextjs";
import { User } from "@/types/chat";
import { ENV } from "@/config/env";
import { syncUserApi } from "@/services/user.service";

interface SocketContextType {
  socket: Socket | null;
  dbUser: User | null;
  isConnected: boolean;
  serverError: string | null;
  retryConnection: () => void;
}

const SocketContext = createContext<SocketContextType>({
  socket: null,
  dbUser: null,
  isConnected: false,
  serverError: null,
  retryConnection: () => {},
});

export const SocketProvider = ({ children }: { children: React.ReactNode }) => {
  const { user, isLoaded } = useUser();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [dbUser, setDbUser] = useState<User | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const retryConnection = useCallback(() => {
    setServerError(null);
    setRetryCount((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (!isLoaded || !user) return;

    let activeSocket: Socket | null = null;
    const emailAddr = user.primaryEmailAddress?.emailAddress || "";
    const emailPrefix = emailAddr.includes("@")
      ? emailAddr.substring(0, emailAddr.indexOf("@"))
      : "User";
    const fallbackUsername = user.fullName || user.username || emailPrefix;

    const initUserAndSocket = async () => {
      try {
        setServerError(null);
        const syncedUser = await syncUserApi({
          clerkId: user.id,
          email: emailAddr,
          username: fallbackUsername,
          avatarUrl: user.imageUrl,
        });

        setDbUser(syncedUser);

        activeSocket = io(ENV.API_URL, {
          query: { userId: syncedUser.id },
          transports: ["websocket"],
          reconnectionAttempts: 5,
        });

        activeSocket.on("connect", () => {
          setIsConnected(true);
          setServerError(null);
        });
        activeSocket.on("disconnect", () => setIsConnected(false));
        activeSocket.on("connect_error", () => {
          setIsConnected(false);
          setServerError("Real-time server disconnected. Reconnecting...");
        });

        setSocket(activeSocket);
      } catch (err) {
        console.warn("Backend offline or waking up:", err);
        setServerError("Chat server is offline or waking up. Some features are paused.");
        setIsConnected(false);

        setDbUser({
          id: user.id,
          clerkId: user.id,
          email: emailAddr,
          username: fallbackUsername,
          avatarUrl: user.imageUrl,
          isOnline: false,
          lastSeen: new Date().toISOString(),
        });
      }
    };

    initUserAndSocket();

    return () => {
      if (activeSocket) activeSocket.disconnect();
    };
  }, [user, isLoaded, retryCount]);

  return (
    <SocketContext.Provider
      value={{ socket, dbUser, isConnected, serverError, retryConnection }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
