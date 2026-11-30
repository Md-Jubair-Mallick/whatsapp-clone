# 💬 Full-Stack Real-Time WhatsApp Clone (PWA + WebRTC + Web Push)

A production-ready, mobile-first real-time messaging and audio/video calling Progressive Web App built with **Next.js**, **Node.js**, **Socket.io**, **PostgreSQL (Prisma)**, **Clerk**, **Cloudinary**, **WebRTC**, and **Web Push**.

## ✨ Key Features

- **Real-Time Messaging & Presence:** Instant bidirectional messaging, live typing indicators, unread message count badges, and online/last-seen status powered by **Socket.io** rooms.
- **Rich Message Interactions:** Quote-reply to specific messages, toggle live emoji reactions, **Delete for Me** (per-user persistence), **Delete for Everyone**, and live blue read receipts (`✓✓`).
- **1-on-1 & Group Chats:** Start direct conversations or create multi-member group chats with role-based participants (`ADMIN` / `MEMBER`).
- **Multimedia & Voice Notes:** Upload images, videos, and documents to **Cloudinary**, or record and send browser audio voice notes using the **MediaRecorder API**.
- **WebRTC Audio & Video Calling:** Peer-to-peer 1-on-1 voice and video calls with Picture-in-Picture preview, mute/camera controls, **live mid-call Voice ↔ Video switching**, and persistent call duration / missed-call cards in chat history.
- **Background Mobile Web Push & Custom Sounds:** Service Worker (`sw.js`) + VAPID **Web Push** alerts that notify users even when the mobile browser is closed, paired with synthesized **Web Audio API** ringtones and message chimes.
- **Installable PWA & Theme System:** Custom app icons and manifest for Android/iOS home-screen installation, semantic CSS design tokens with a **Dark / Light theme toggle**, and resilient offline cold-start handling.

---

## 🛠️ Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | Next.js (App Router), React, TypeScript, Tailwind CSS, Lucide Icons |
| **Backend** | Node.js, Express, Socket.io, TypeScript |
| **Database & ORM** | PostgreSQL (Neon), Prisma ORM |
| **Authentication** | Clerk |
| **Media & Real-Time Audio/Video** | Cloudinary (Unsigned Upload API), WebRTC (`RTCPeerConnection`), Web Audio API |
| **Notifications & PWA** | Web Push (`web-push` + VAPID), Service Worker, Web App Manifest |
| **Deployment** | Vercel (Frontend), Render (Backend), Neon (Database) |

---

## 🏗️ Project Architecture

```text
whatsapp-clone/
├── client/                              # Next.js Frontend (Deployed on Vercel)
│   ├── public/
│   │   ├── sw.js                        # Background Push & Notification Click Service Worker
│   │   ├── icon-192.svg                 # PWA Home Screen Icon (192x192)
│   │   └── icon-512.svg                 # PWA Maskable Icon (512x512)
│   └── src/
│       ├── app/                         # App Router pages, layout & PWA manifest.ts
│       ├── components/
│       │   ├── sidebar/                 # Sidebar, ConversationItem, CreateGroupModal
│       │   ├── chat/                    # ChatWindow, ChatHeader, MessageBubble, MessageInput
│       │   └── call/                    # VoiceCallModal, CallControls
│       ├── config/                      # Environment variables & shared Socket event constants
│       ├── context/                     # Global Socket.io & user session provider
│       ├── hooks/                       # useConversations, useChatWindow, useSidebar, useVoiceCall, useTheme
│       ├── services/                    # Typed REST API & Cloudinary upload clients
│       ├── lib/                         # WebRTC helpers, Web Audio synthesizer, Push notifications, Formatters
│       ├── styles/                      # Semantic CSS tokens (Dark/Light), reusable classes & animations
│       └── types/                       # Shared TypeScript interfaces
│
└── server/                              # Express + Socket.io Backend (Deployed on Render)
    ├── prisma/
    │   └── schema.prisma                # User, Conversation, Participant, Message, PushSubscription
    └── src/
        ├── config/                      # Fail-fast env validation & shared Socket event constants
        ├── controllers/                 # HTTP request/response controllers
        ├── services/                    # Prisma database & Web Push business logic
        ├── routes/                      # Express REST API routes
        ├── socket/                      # Modular Socket.io chat & WebRTC call signaling handlers
        ├── lib/                         # Singleton Prisma client
        └── index.ts                     # Server entry point
```

---

## 🚀 Local Setup & Installation

### Prerequisites
- Node.js 18+
- A [Neon](https://neon.tech) PostgreSQL database
- A [Clerk](https://clerk.com) application
- A [Cloudinary](https://cloudinary.com) account with an unsigned upload preset

### 1. Clone the Repository
```bash
git clone https://github.com
cd whatsapp-clone
```

### 2. Backend Setup (`/server`)
```bash
cd server
npm install
npx web-push generate-vapid-keys
```

Create `server/.env`:
```env
DATABASE_URL="postgresql://user:password@ep-example.aws.neon.tech/neondb?sslmode=require"
PORT=5000
FRONTEND_URL="http://localhost:3000"
VAPID_PUBLIC_KEY="your_generated_vapid_public_key"
VAPID_PRIVATE_KEY="your_generated_vapid_private_key"
VAPID_SUBJECT="mailto:your-email@example.com"
```

Push the Prisma schema to PostgreSQL and start the development server:
```bash
npx prisma generate
npx prisma db push
npm run dev
```

### 3. Frontend Setup (`/client`)
Open a new terminal tab:
```bash
cd client
npm install
```

Create `client/.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:5000
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_your_clerk_publishable_key
CLERK_SECRET_KEY=sk_test_your_clerk_secret_key
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_AFTER_SIGN_OUT_URL=/sign-in
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=your_cloud_name
NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET=whatsapp_unsigned
NEXT_PUBLIC_VAPID_PUBLIC_KEY=your_generated_vapid_public_key
```

Start the Next.js development server:
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in two browser windows (normal + incognito) to test real-time messaging, media sharing, push alerts, and audio/video calls.

---

## 🌐 Production Deployment

- **Backend (`/server`):** Hosted on **Render** (`npm install && npx prisma generate && npm run build` → `npm start`).
- **Frontend (`/client`):** Hosted on **Vercel** with Root Directory set to `client`, `NEXT_PUBLIC_API_URL` pointing to the Render service URL, and `FRONTEND_URL` on Render pointing to the Vercel domain.
