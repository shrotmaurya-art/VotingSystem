# 🗳️ EVM Desktop — Electronic Voting Machine

A professional, production-grade **Electronic Voting Machine (EVM)** desktop application built for school elections. Designed with the gravitas of a government-grade system and the security of Firestore transactions.

---

## ✨ Features

- **Kiosk Voter Screen** — Fullscreen, frameless, kiosk-mode voting booth that locks down the machine
- **Admin Dashboard** — Full election management with houses, candidates, election control, and live results
- **Real-Time Sync** — Firestore `onSnapshot` listeners for live vote counts and election state
- **Atomic Vote Transactions** — Every vote is a Firestore `runTransaction()` — no partial writes, ever
- **Splash Screen** — Branded startup screen with school crest and animated entrance
- **Session-Based Voting** — Admin enables a session per voter; one vote per session, enforced atomically
- **PDF & Excel Export** — Download election results as professional reports
- **Encrypted Admin Auth** — Admin password is bcrypt-hashed; session token stored in Electron `safeStorage`
- **Cross-Platform** — Builds for Windows, macOS, and Linux via `electron-builder`

---

## 🏗️ Tech Stack

| Layer | Technology |
|---|---|
| **Desktop Shell** | Electron.js |
| **Frontend** | React 18 + TypeScript |
| **Bundler** | Vite + vite-plugin-electron |
| **Styling** | Tailwind CSS 3 |
| **Backend** | Firebase Firestore (Spark free tier) |
| **Auth** | bcryptjs (client-side hash) + Electron safeStorage |
| **Export** | jsPDF + SheetJS (xlsx) |
| **Audio** | Howler.js |

> **No Cloud Functions.** All logic runs client-side with Firestore Security Rules enforcing integrity server-side.

---

## 📂 Project Structure

```
evm-desktop/
├── src/
│   ├── config/              # Centralized timing constants
│   │   └── timing.ts
│   ├── constants/           # Firestore collection name constants
│   │   └── collections.ts
│   ├── hooks/               # Custom React hooks for Firebase
│   │   ├── useAutoLogout.ts
│   │   ├── useCandidates.ts
│   │   ├── useElection.ts
│   │   ├── useHouses.ts
│   │   └── useVotingSession.ts
│   ├── main/                # Electron main process
│   │   ├── index.ts         # Window management, IPC, shortcuts
│   │   └── preload.ts       # Context bridge (whitelisted channels)
│   ├── renderer/            # React app (renderer process)
│   │   ├── assets/          # Static images (school crest, logos)
│   │   ├── animations.css   # CSS keyframes & design tokens
│   │   ├── index.css        # Tailwind directives & base styles
│   │   ├── App.tsx          # Router & splash screen orchestration
│   │   ├── main.tsx         # React entry point
│   │   ├── components/
│   │   │   ├── SplashScreen.tsx
│   │   │   ├── ErrorBoundary.tsx
│   │   │   ├── CandidateForm.tsx
│   │   │   ├── HouseForm.tsx
│   │   │   ├── admin/
│   │   │   │   └── AdminLayout.tsx
│   │   │   └── voter/
│   │   │       ├── CandidateVoteCard.tsx
│   │   │       ├── ConfirmVoteModal.tsx
│   │   │       ├── HouseHeaderRow.tsx
│   │   │       └── VoteSuccessOverlay.tsx
│   │   └── pages/
│   │       ├── AdminLogin.tsx
│   │       ├── admin/
│   │       │   ├── AdminOverview.tsx
│   │       │   ├── CandidateList.tsx
│   │       │   ├── ElectionControl.tsx
│   │       │   ├── HouseList.tsx
│   │       │   └── ResultsDashboard.tsx
│   │       └── voter/
│   │           └── VotingScreen.tsx
│   ├── services/
│   │   ├── export.ts        # PDF & Excel export logic
│   │   ├── firebase/
│   │   │   ├── config.ts    # Firebase app initialization
│   │   │   ├── auth.ts      # Admin password hash/verify
│   │   │   ├── candidates.ts
│   │   │   ├── elections.ts
│   │   │   ├── houses.ts
│   │   │   └── voting.ts    # castVote transaction
│   │   └── utils/
│   │       └── imageUtils.ts # Base64 image conversion
│   ├── types/
│   │   └── index.ts         # TypeScript interfaces
│   └── utils/
│       └── animation.ts     # DOM animation helpers
├── firestore.rules           # Firestore Security Rules
├── index.html
├── package.json
├── tailwind.config.js
├── tsconfig.json
├── vite.config.ts
└── .env.example              # Environment variable template
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** ≥ 18
- **npm** ≥ 9
- A **Firebase project** with Firestore enabled (Spark free tier is fine)

### 1. Clone the repo

```bash
git clone https://github.com/shrotmaurya-art/evm-desktop.git
cd evm-desktop
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure Firebase

Create a `.env` file in the project root with your Firebase config:

```env
VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
VITE_FIREBASE_APP_ID=your-app-id
```

### 4. Deploy Firestore Security Rules

Copy the contents of `firestore.rules` into **Firebase Console → Firestore → Rules** and publish.

### 5. Run in development

```bash
npm run dev
```

### 6. Build for production

```bash
npm run build
```

The installer will be generated in the `release/` directory.

---

## 🔐 Security Model

| Layer | Protection |
|---|---|
| **Admin Password** | bcrypt-hashed (12 rounds), stored in Firestore `config/admin` |
| **Admin Session** | Encrypted via Electron `safeStorage`, stored on disk — never in localStorage |
| **Vote Integrity** | Firestore `runTransaction()` — atomically verifies session + election state before writing |
| **Server Rules** | Firestore Security Rules enforce: votes are append-only, sessions can only transition `ENABLED → USED` |
| **Kiosk Mode** | Voter window is fullscreen, frameless, `alwaysOnTop` in production — no escape for voters |

---

## 🗳️ Vote Transaction Flow

Every vote executes as a **single atomic Firestore transaction**:

```
1. READ  sessions/{id}    → verify status === 'ENABLED'
2. READ  elections/{id}   → verify status === 'ACTIVE'
3. READ  candidates/{id}  → verify isDeleted === false
4. WRITE sessions/{id}    → set status = 'USED'
5. WRITE candidates/{id}  → increment voteCount
6. WRITE elections/{id}   → increment totalVotes
7. WRITE votes/{new}      → create vote record
```

If **any step fails**, the entire transaction rolls back. Zero partial writes.

---

## 🖥️ Two-Window Architecture

| Window | Mode | Purpose |
|---|---|---|
| **Voter Window** | Kiosk (fullscreen, frameless) | Opens on app launch. Locked down for voters. |
| **Admin Window** | Normal (resizable, framed) | Opens on demand via hidden button on voter screen. |

**Keyboard Shortcuts:**
- `Ctrl+Shift+Q` — Destroy voter window (exit kiosk mode)
- `Ctrl+Shift+A` — Open/focus admin window

---

## 📊 Election State Machine

```
IDLE → ACTIVE → PAUSED → ACTIVE → ENDED → IDLE (reset)
```

- **IDLE** — No voting, no results
- **ACTIVE** — Admin can enable sessions; voting allowed
- **PAUSED** — Voting frozen; counts preserved
- **ENDED** — Full results visible; export available
- **Reset** — Only from ENDED; requires double-confirmation

---

## 📄 License

This project is private and intended for institutional use only.

---

## 👤 Author

**shrotmaurya-art** — [GitHub](https://github.com/shrotmaurya-art)
