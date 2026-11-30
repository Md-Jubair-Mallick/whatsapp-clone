"use client";

import { Message } from "@/types/chat";
import { formatLastMessagePreview, getFallbackAvatar } from "./formatters";
import { apiRequest } from "@/services/api";

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function registerBackgroundPush(userId: string) {
  if (typeof window === "undefined") return;
  if (!("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) {
    return;
  }

  const permission =
    Notification.permission === "default"
      ? await Notification.requestPermission()
      : Notification.permission;

  if (permission !== "granted") return;

  const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
  if (!vapidPublicKey) return;

  try {
    const registration = await navigator.serviceWorker.register("/sw.js");
    await navigator.serviceWorker.ready;

    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
      });
    }

    await apiRequest("/api/users/push-subscribe", {
      method: "POST",
      body: JSON.stringify({ userId, subscription }),
    });
  } catch (err) {
    console.warn("Background push registration skipped:", err);
  }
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
    tag,
    silent: true,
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
    icon: chatAvatar || msg.sender?.avatarUrl || getFallbackAvatar(chatTitle),
    tag: `chat-${msg.conversationId}`,
    ...(onSelectChat ? { onClick: onSelectChat } : {}),
  });
}
