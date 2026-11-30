"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSocket } from "@/context/SocketContext";
import { Conversation, Message } from "@/types/chat";

export function useChatWindow(activeChat: Conversation | null) {
    const { socket, dbUser } = useSocket();

    const [messages, setMessages] = useState<Message[]>([]);
    const [isLoadingHistory, setIsLoadingHistory] = useState(false);
    const [inputText, setInputText] = useState("");
    const [isPartnerTyping, setIsPartnerTyping] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [replyingTo, setReplyingTo] = useState<Message | null>(null);


    // Voice recording state
    const [isRecordingAudio, setIsRecordingAudio] = useState(false);
    const [recordingSeconds, setRecordingSeconds] = useState(0);

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const audioRecorderRef = useRef<MediaRecorder | null>(null);
    const audioStreamRef = useRef<MediaStream | null>(null);
    const audioChunksRef = useRef<Blob[]>([]);
    const timerRef = useRef<NodeJS.Timeout | null>(null);
    const shouldSendAudioRef = useRef(true);

    // Memoized chat partner & header info
    const { partner, chatTitle, chatAvatar } = useMemo(() => {
        if (!activeChat) return { partner: undefined, chatTitle: "", chatAvatar: "" };
        const otherUser = activeChat.participants?.find((p) => p.userId !== dbUser?.id)?.user;
        const title = activeChat.isGroup ? activeChat.groupName || "Group Chat" : otherUser?.username || "User";
        const avatar = activeChat.isGroup
            ? activeChat.groupAvatar || `https://ui-avatars.com{encodeURIComponent(title)}&background=00a884&color=fff`
            : otherUser?.avatarUrl || `https://ui-avatars.com{encodeURIComponent(title)}&background=00a884&color=fff`;
        return { partner: otherUser, chatTitle: title, chatAvatar: avatar };
    }, [activeChat, dbUser?.id]);

    // 1. Load message history when activeChat changes
    useEffect(() => {
        if (!activeChat?.id) return;

        const controller = new AbortController();
        setIsLoadingHistory(true);
        setIsPartnerTyping(false);
        setReplyingTo(null);

        const fetchMessages = async () => {
            try {
                const query = dbUser?.id ? `?userId=${encodeURIComponent(dbUser.id)}` : "";
                const res = await fetch(
                    `${process.env.NEXT_PUBLIC_API_URL}/api/conversations/${activeChat.id}/messages${query}`,
                    { signal: controller.signal }
                );

                const data = await res.json();
                setMessages(Array.isArray(data) ? data : []);
            } catch (err: unknown) {
                if ((err as Error).name !== "AbortError") {
                    console.error("Failed to fetch messages:", err);
                    setMessages([]);
                }
            } finally {
                setIsLoadingHistory(false);
            }
        };

        fetchMessages();
        return () => controller.abort();
    }, [activeChat?.id]);

    // 2. Mark unread messages as READ
    useEffect(() => {
        if (!socket || !activeChat?.id || !dbUser?.id || messages.length === 0) return;

        const hasUnreadFromOthers = messages.some(
            (m) => m.senderId !== dbUser.id && m.status !== "READ"
        );
        if (hasUnreadFromOthers) {
            socket.emit("mark_messages_read", {
                conversationId: activeChat.id,
                readerId: dbUser.id,
            });
        }
    }, [activeChat?.id, messages, socket, dbUser?.id]);

    // 3. Socket event listeners
    useEffect(() => {
        if (!socket || !activeChat?.id) return;

        const onReceiveMessage = (msg: Message) => {
            if (msg.conversationId === activeChat.id) {
                setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
            }
        };

        const onMessagesRead = ({ conversationId }: { conversationId: string }) => {
            if (conversationId === activeChat.id) {
                setMessages((prev) => prev.map((m) => ({ ...m, status: "READ" })));
            }
        };

        const onUserTyping = ({ conversationId, userId }: { conversationId: string; userId: string }) => {
            if (conversationId === activeChat.id && userId !== dbUser?.id) {
                setIsPartnerTyping(true);
            }
        };

        const onUserStopTyping = ({ conversationId, userId }: { conversationId: string; userId: string }) => {
            if (conversationId === activeChat.id && userId !== dbUser?.id) {
                setIsPartnerTyping(false);
            }
        };
        const onMessageReacted = ({
            messageId,
            reactions,
        }: {
            messageId: string;
            reactions: { userId: string; emoji: string }[];
        }) => {
            setMessages((prev) =>
                prev.map((m) => (m.id === messageId ? { ...m, reactions } : m))
            );
        };

        const onMessageDeleted = ({ messageId }: { messageId: string }) => {
            setMessages((prev) =>
                prev.map((m) =>
                    m.id === messageId
                        ? { ...m, isDeleted: true, content: null, mediaUrl: null, mediaType: null, reactions: [] }
                        : m
                )
            );
        };

        const onMessageDeletedForMe = ({ messageId }: { messageId: string }) => {
            setMessages((prev) => prev.filter((m) => m.id !== messageId));
        };

        socket.on("message_deleted_for_me", onMessageDeletedForMe);
        socket.on("receive_message", onReceiveMessage);
        socket.on("messages_read", onMessagesRead);
        socket.on("user_typing", onUserTyping);
        socket.on("user_stop_typing", onUserStopTyping);
        socket.on("message_reacted", onMessageReacted);
        socket.on("message_deleted", onMessageDeleted);

        return () => {
            socket.off("receive_message", onReceiveMessage);
            socket.off("messages_read", onMessagesRead);
            socket.off("user_typing", onUserTyping);
            socket.off("user_stop_typing", onUserStopTyping);
            socket.off("message_deleted", onMessageDeleted);
            socket.off("message_reacted", onMessageReacted);
            socket.off("message_deleted_for_me", onMessageDeletedForMe);
        };
    }, [socket, activeChat?.id, dbUser?.id]);

    // 4. Auto-scroll to bottom
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages.length, isPartnerTyping]);

    // Cleanup audio stream & timers on unmount
    useEffect(() => {
        return () => {
            if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
            if (timerRef.current) clearInterval(timerRef.current);
            audioStreamRef.current?.getTracks().forEach((t) => t.stop());
        };
    }, []);

    // 5. Typing handler
    const handleTyping = (value: string) => {
        setInputText(value);
        if (!socket || !activeChat || !dbUser) return;

        socket.emit("typing", { conversationId: activeChat.id, userId: dbUser.id });

        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = setTimeout(() => {
            socket.emit("stop_typing", { conversationId: activeChat.id, userId: dbUser.id });
        }, 1500);
    };

    // 6. Send text message handler
    const handleSendMessage = (e: React.FormEvent) => {
        e.preventDefault();
        if (!inputText.trim() || !socket || !activeChat || !dbUser) return;

        socket.emit("send_message", {
            conversationId: activeChat.id,
            senderId: dbUser.id,
            content: inputText.trim(),
            replyToId: replyingTo?.id || null,
        });

        socket.emit("stop_typing", { conversationId: activeChat.id, userId: dbUser.id });
        setInputText("");
        setReplyingTo(null);
        setShowEmojiPicker(false);
    };

    // 7. Cloudinary media upload handler
    const uploadAndSendMedia = useCallback(
        async (file: File | Blob, fileName?: string) => {
            if (!socket || !activeChat || !dbUser) return;

            const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim();
            const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET?.trim();
            if (!cloudName || !uploadPreset) {
                console.error("Missing Cloudinary env variables in client/.env.local");
                return;
            }

            setIsUploading(true);
            try {
                const formData = new FormData();
                formData.append("file", file, fileName || (file instanceof File ? file.name : "voice-note.webm"));
                formData.append("upload_preset", uploadPreset);

                const uploadUrl = [
                    "https:/",
                    "api.cloudinary.com",
                    "v1_1",
                    cloudName,
                    "auto",
                    "upload",
                ].join("/");

                const res = await fetch(uploadUrl, { method: "POST", body: formData });
                const data = await res.json();

                if (!res.ok || !data.secure_url) {
                    console.error("Cloudinary rejected upload:", data);
                    return;
                }

                const mime = file.type || "";
                let mediaType: "image" | "video" | "audio" | "file" = "file";
                if (mime.startsWith("image/")) mediaType = "image";
                else if (mime.startsWith("audio/")) mediaType = "audio";
                else if (mime.startsWith("video/")) mediaType = "video";

                socket.emit("send_message", {
                    conversationId: activeChat.id,
                    senderId: dbUser.id,
                    content: "",
                    mediaUrl: data.secure_url,
                    mediaType,
                });
                setReplyingTo(null);
            } catch (err) {
                console.error("Media upload failed:", err);
            } finally {
                setIsUploading(false);
            }
        },
        [socket, activeChat, dbUser]
    );

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.item(0);
        if (!file) return;
        await uploadAndSendMedia(file);
        e.target.value = "";
    };

    // 8. Voice recording handlers
    const startVoiceRecording = async () => {
        if (!navigator.mediaDevices?.getUserMedia) {
            alert(
                "Microphone access requires HTTPS or localhost. If testing on your phone over local Wi-Fi, deploy to Vercel (HTTPS) or use an HTTPS tunnel."
            );
            return;
        }
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            audioStreamRef.current = stream;
            audioChunksRef.current = [];
            shouldSendAudioRef.current = true;

            const recorder = new MediaRecorder(stream);
            audioRecorderRef.current = recorder;

            recorder.ondataavailable = (event) => {
                if (event.data.size > 0) audioChunksRef.current.push(event.data);
            };

            recorder.onstop = async () => {
                stream.getTracks().forEach((track) => track.stop());
                if (timerRef.current) clearInterval(timerRef.current);
                setIsRecordingAudio(false);
                setRecordingSeconds(0);

                if (shouldSendAudioRef.current && audioChunksRef.current.length > 0) {
                    const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" });
                    await uploadAndSendMedia(audioBlob, `voice-${Date.now()}.webm`);
                }
            };

            recorder.start();
            setIsRecordingAudio(true);
            setRecordingSeconds(0);
            timerRef.current = setInterval(() => {
                setRecordingSeconds((prev) => prev + 1);
            }, 1000);
        } catch (err) {
            console.error("Microphone permission denied or unavailable:", err);
        }
    };

    const stopVoiceRecording = (send: boolean) => {
        shouldSendAudioRef.current = send;
        if (audioRecorderRef.current && audioRecorderRef.current.state !== "inactive") {
            audioRecorderRef.current.stop();
        }
    };

    const formatDuration = (sec: number) => {
        const mins = Math.floor(sec / 60);
        const rem = sec % 60;
        return `${mins}:${rem.toString().padStart(2, "0")}`;
    };
    const reactToMessage = (messageId: string, emoji: string) => {
        if (!socket || !activeChat || !dbUser) return;
        socket.emit("react_message", {
            messageId,
            conversationId: activeChat.id,
            userId: dbUser.id,
            emoji,
        });
    };

    const deleteMessage = (messageId: string) => {
        if (!socket || !activeChat || !dbUser) return;
        socket.emit("delete_message", {
            messageId,
            conversationId: activeChat.id,
            userId: dbUser.id,
        });
    };
    const deleteMessageForMe = (messageId: string) => {
        if (!socket || !dbUser) return;
        // Optimistically remove immediately from local state
        setMessages((prev) => prev.filter((m) => m.id !== messageId));
        socket.emit("delete_message_for_me", {
            messageId,
            userId: dbUser.id,
        });
    };

    return {
        dbUser,
        messages,
        isLoadingHistory,
        inputText,
        isPartnerTyping,
        isUploading,
        showEmojiPicker,
        isRecordingAudio,
        recordingSeconds,
        messagesEndRef,
        fileInputRef,
        partner,
        chatTitle,
        chatAvatar,
        replyingTo,
        setShowEmojiPicker,
        setInputText,
        handleTyping,
        handleSendMessage,
        handleFileChange,
        startVoiceRecording,
        stopVoiceRecording,
        formatDuration,
        setReplyingTo,
        reactToMessage,
        deleteMessage,
        deleteMessageForMe,
    }
};