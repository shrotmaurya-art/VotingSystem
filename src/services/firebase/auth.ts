import bcrypt from 'bcryptjs';
import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore';
import {
  signInAnonymously,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { db, auth } from './config';
import { COLLECTIONS } from '../../constants/collections';
import type { AdminConfig } from '../../types/index';

// ---------------------------------------------------------------------------
// Document reference — always points to Firestore: config/admin
// ---------------------------------------------------------------------------
const adminDocRef = () => doc(db, COLLECTIONS.CONFIG, 'admin');

// ---------------------------------------------------------------------------
// Type guard — ensures Firestore DocumentData is a valid AdminConfig before
// accessing any fields. Never access raw DocumentData directly (implicit any).
// ---------------------------------------------------------------------------
function isAdminConfig(data: unknown): data is AdminConfig {
  return (
    typeof data === 'object' &&
    data !== null &&
    typeof (data as Record<string, unknown>).passwordHash === 'string'
  );
}

// ---------------------------------------------------------------------------
// isAdminInitialized
// Check whether the config/admin document exists in Firestore.
// Returns false on first launch or any network/Firestore error.
// ---------------------------------------------------------------------------
export async function isAdminInitialized(): Promise<boolean> {
  try {
    const snap = await getDoc(adminDocRef());
    return snap.exists();
  } catch {
    // Treat any error as "not initialized" — login page shows setup form
    return false;
  }
}

// ---------------------------------------------------------------------------
// initializeAdminPassword
// Hash the password with bcrypt (12 rounds) and save to Firestore.
// Writes an object typed against AdminConfig — no raw anonymous objects.
// ---------------------------------------------------------------------------
export async function initializeAdminPassword(password: string): Promise<void> {
  if (password.length < 8) {
    throw new Error('Password must be at least 8 characters.');
  }

  const passwordHash = await bcrypt.hash(password, 12);

  // Type the write against AdminConfig (omitting runtime-only fields)
  const adminData: Pick<AdminConfig, 'passwordHash' | 'createdAt'> = {
    passwordHash,
    // serverTimestamp() resolves to a Firestore Timestamp on next read
    createdAt: serverTimestamp() as AdminConfig['createdAt'],
  };

  await setDoc(adminDocRef(), adminData);
}

// ---------------------------------------------------------------------------
// verifyAdminPassword
// Fetch config/admin, run bcrypt.compare(), return true/false.
// NEVER throws on a wrong password — only throws on genuine network errors.
// After a successful verify: sign in anonymously to provide request.auth
// context for Firestore Security Rules.
// ---------------------------------------------------------------------------
export async function verifyAdminPassword(password: string): Promise<boolean> {
  const snap = await getDoc(adminDocRef());

  if (!snap.exists()) return false;

  const data: unknown = snap.data();

  // Guard: cast only after type check — never access DocumentData directly
  if (!isAdminConfig(data)) return false;

  const match = await bcrypt.compare(password, data.passwordHash);

  if (match) {
    // Internal mechanism: provides request.auth != null for Security Rules.
    // Uses anonymous auth — no Firebase Console setup required.
    // Failure here is non-fatal and silently ignored.
    try {
      await signInAnonymously(auth);
    } catch {
      // Non-fatal — bcrypt verification already confirmed the admin identity
    }
  }

  return match;
}

// ---------------------------------------------------------------------------
// signOutAdmin
// Signs out of Firebase Auth and should be followed by IPC clearToken().
// ---------------------------------------------------------------------------
export async function signOutAdmin(): Promise<void> {
  try {
    await firebaseSignOut(auth);
  } catch {
    // Ignore sign-out errors — token will be cleared regardless
  }
}
