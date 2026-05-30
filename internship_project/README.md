# Internship Project (YourTube)

Extended from the training YouTube clone. **Week 1:** Video calls with friends.

## Stack

- **Frontend:** Next.js (React), Tailwind, Firebase Auth
- **Backend:** Express, MongoDB, Socket.io (WebRTC signaling)

## Week 1 features

- 1:1 video calls between users
- Screen share (choose a browser tab — e.g. YouTube)
- Record call and **save `.webm` file to your device**

## Setup

### 1. Server

```bash
cd server
cp .env.example .env
# Edit .env — set DB_URL and CLIENT_URL
npm install
npm start
```

### 2. Frontend

```bash
cd yourtube
cp .env.local.example .env.local
# Edit .env.local — BACKEND_URL and NEXT_PUBLIC_SOCKET_URL
npm install
npm run dev
```

Open http://localhost:3000 → Sign in → **Video Call** in sidebar or header.

### MongoDB connection failed?

Atlas → **Network Access** → **Add IP** → **Allow access from anywhere** (`0.0.0.0/0`) or your current IP → wait 1–2 min → restart server.

### OAuth / Google sign-in

- Put **Firebase Web config** in `.env.local` (`NEXT_PUBLIC_FIREBASE_*`).
- Do **not** paste OAuth `client_secret` JSON into `.env.local`.
- Enable Google in **Firebase Console → Authentication → Google**.
- OAuth origins: `http://localhost:3000` (port **3000**, not 5000).

### 3. Test a call

1. Sign in with **two different Google accounts** (two browsers or incognito).
2. User A: open **Video Call** → copy room link or **Call** a friend.
3. User B: join the same room.
4. Allow camera/mic. Use **Share screen** → pick YouTube tab.
5. **Record** → **Stop** → **Save to device**.

## Deploy

- Frontend: **Vercel** — set `BACKEND_URL`, `NEXT_PUBLIC_SOCKET_URL`
- Backend: **Render/Railway** — set `DB_URL`, `CLIENT_URL`, enable WebSocket
- HTTPS required for camera/mic in production

## Firebase setup

Use **Web app** keys in `yourtube/.env.local` (not the service account JSON).

1. Firebase Console → **Project settings** → **Your apps** → **Web** `</>`
2. Copy `apiKey` and `appId` into `.env.local`
3. Enable **Google** sign-in under Authentication

Service account file (if you downloaded it): save as `server/firebase-admin.json` (gitignored). Not needed for Google login in the browser.

**Security:** If you pasted a service account private key in a shared file, rotate it in Firebase Console → Service accounts → Generate new key.

## API keys (Week 1)

| Item | Required? |
|------|-----------|
| MongoDB Atlas `DB_URL` | Yes |
| Firebase Web config in `.env.local` | Yes |
| Socket.io / WebRTC | No extra keys |

Razorpay, SMS, email — **later weeks**.
