import { initializeApp, FirebaseApp } from 'firebase/app';
import { getFirestore, Firestore } from 'firebase/firestore';
import { getAuth, Auth } from 'firebase/auth';

// ---------------------------------------------------------------------------
// ENV Guard — throw early with a clear message if any variable is missing.
// This surfaces misconfiguration at startup before any Firestore call is made.
// ---------------------------------------------------------------------------
const requiredEnvVars = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
] as const;

for (const key of requiredEnvVars) {
  if (!import.meta.env[key]) {
    throw new Error(
      `[EVM] Missing required environment variable: ${key}. ` +
        'Copy .env.example to .env and fill in your Firebase project values.'
    );
  }
}

// ---------------------------------------------------------------------------
// Firebase configuration — values sourced exclusively from import.meta.env
// ---------------------------------------------------------------------------
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string,
  // storageBucket intentionally omitted — this project does NOT use Storage.
  // Images are stored as Base64 strings in Firestore documents.
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string,
  appId: import.meta.env.VITE_FIREBASE_APP_ID as string,
};

// ---------------------------------------------------------------------------
// Firebase initialisation
// ---------------------------------------------------------------------------
const app: FirebaseApp = initializeApp(firebaseConfig);

/**
 * Firestore database instance.
 * Use this for ALL reads and writes — never import getFirestore() elsewhere.
 */
const db: Firestore = getFirestore(app);

/**
 * Firebase Auth instance.
 * Used for admin authentication only.
 */
const auth: Auth = getAuth(app);

// NOTE: Firebase Storage is intentionally NOT initialised or exported.
// This project operates on the Firebase Spark (free) plan and does not
// have Storage enabled. All images are stored as Base64 in Firestore.

export { app, db, auth };
