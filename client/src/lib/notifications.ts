"use client";

import { Message } from "@/types/chat";
import { formatLastMessagePreview, getFallbackAvatar } from "./formatters";

export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "denied";
  }
  if (Notification.permission === "default") {
    return Notification.requestPermission();
  }
  return Notification.permission;
}

interface ShowNotificationOptions {
  title: string;
  body: string;
  icon?: string;
  tag?: string;
  onClick?: () => void;
}

export function showBrowserNotification({
  title,
  body,
  icon,
  tag,
  onClick,
}: ShowNotificationOptions) {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission !== "granted") return;

  const notification = new Notification(title, {
    body,
    icon: icon || getFallbackAvatar(title),
    tag, // Replaces older notifications from the same conversation instead of spamming
    silent: true, // Prevents OS double-sound since our Web Audio chime already plays
  });

  notification.onclick = () => {
    window.focus();
    notification.close();
    onClick?.();
  };
}

export function notifyIncomingMessage(
  msg: Message,
  chatTitle: string,
  chatAvatar: string,
  onSelectChat?: () => void
) {
  showBrowserNotification({
    title: chatTitle || msg.sender?.username || "New Message",
    body: formatLastMessagePreview(msg),
    icon: chatAvatar || msg.sender?.avatarUrl,
    tag: `chat-${msg.conversationId}`,
    onClick: onSelectChat,
  });
}
