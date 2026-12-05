# Alap — Full-Stack Minimal Social Media Platform

**Alap** is a full-stack Facebook-inspired social media application crafted with a calm, minimalist design and structured cleanly into two standalone parts: **`backend/`** and **`frontend/`**.

## Tech Stack

- **MERN Core**: MongoDB (Mongoose), Express 5, React 19, Node.js
- **State & Routing**: Redux Toolkit (`@reduxjs/toolkit`, `react-redux`), React Router DOM v7
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`) with native `light-dark()` color-scheme tokens (System / Light / Dark)
- **Authentication & Security**:
  - JWT Access Tokens + HttpOnly Refresh Token rotation
  - **Google OAuth 2.0 API** (`google-auth-library` ID Token verification + server-side OAuth2 redirect flow + `@react-oauth/google`)
  - **Nodemailer** email verification (6-digit OTP + link) and password reset emails (real SMTP or automatic Ethereal dev preview)
  - **Helmet** security headers, CORS with credentials, `bcryptjs`, and Express rate limiting
- **Real-Time**: Socket.IO for live Messenger chat, typing indicators, read receipts, online presence, and instant notifications

## Features

- **Home Feed & Rich Composer**: Text posts, multi-photo/video uploads, interactive polls, feelings, locations, audience privacy (`Public`, `Friends`, `Only me`), edit/delete, bookmarking, and repost/share with commentary.
- **6 Reactions & Nested Comments**: Floating reaction dock (Like, Love, Care, Haha, Wow, Sad), comment likes, and threaded replies.
- **24-Hour Stories**: Create photo or gradient text stories and browse them in an interactive auto-advancing viewer with view counts and emoji reactions.
- **Profiles**: Cover & avatar uploads, About details, Posts, Friends, Photos, and Edit Profile dialog.
- **Friends Network**: Send, cancel, accept, decline requests, unfriend, mutual friend counts, and Discover suggestions.
- **Real-Time Messenger**: 1-on-1 conversations, live typing indicator, online presence dots, photo messages, read receipts, and unread badges.
- **Circles (Groups)**: Discover, create, join/leave communities with dedicated group feeds and member lists.
- **Marketplace**: Browse, search, filter, publish items with photos, toggle sold status, and message sellers directly.
- **Global Search, Notifications & Settings**: Instant search across people/posts/circles/listings, real-time notifications, privacy settings, password updates, and 3-state appearance controls.

## Quick Start

### 1. Start the Backend (`http://localhost:5000`)

```bash
cd backend
npm install
npm run dev
```

> **Zero-setup Dev MongoDB**: If `MONGO_URI` in `backend/.env` is not reachable locally while `USE_IN_MEMORY_DB=auto`, the backend automatically boots a local in-memory MongoDB and seeds demo users, posts, polls, stories, circles, listings, and chats.  
> **Demo Account**: `anika@alap.social` / `Password123!` (or click **Instant Demo Access** on the sign-in screen).

### 2. Start the Frontend (`http://localhost:5173`)

```bash
cd frontend
npm install
npm run dev
```

## Deploying on Render

Deploy the repository as a single **Web Service** using the included `render.yaml` Blueprint. Keep the Root Directory blank; the build installs backend and frontend dependencies and builds the frontend, and the backend serves the built app. Set `MONGO_URI` to your MongoDB Atlas connection string and `CLIENT_URL` to the deployed service URL when prompted. The Blueprint generates the JWT secrets.

## Environment Variables

Copy `backend/.env.example` → `backend/.env` and `frontend/.env.example` → `frontend/.env` to configure production MongoDB Atlas, Google OAuth 2.0 credentials (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `VITE_GOOGLE_CLIENT_ID`), and Nodemailer SMTP settings.
