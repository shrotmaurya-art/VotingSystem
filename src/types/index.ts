import { Timestamp } from 'firebase/firestore';

// ---------------------------------------------------------------------------
// String literal union types — export for use in hooks, guards, and UI logic
// ---------------------------------------------------------------------------

/** All valid states an Election document can be in. */
export type ElectionStatus = 'IDLE' | 'ACTIVE' | 'PAUSED' | 'ENDED';

/** All valid states a VotingSession document can be in. */
export type SessionStatus = 'ENABLED' | 'USED' | 'DISABLED';

// ---------------------------------------------------------------------------
// Core domain interfaces
// ---------------------------------------------------------------------------

/**
 * Represents a school house (team/group) competing in an election.
 * logoBase64: the house logo stored as a Base64 data-URL string (≤500KB).
 */
export interface House {
  id: string;
  name: string;
  /** Hex colour string, e.g. "#E63946". Used for UI accents. */
  color: string;
  /** House logo as a Base64 data-URL. Stored directly in Firestore. */
  logoBase64: string;
  description?: string;
  createdAt: Timestamp;
}

/**
 * Represents a candidate standing in an election.
 * photoBase64: candidate photo stored as a Base64 data-URL string (≤500KB).
 * isDeleted: soft-delete flag — deleted candidates are hidden but preserved
 * in historical vote records for audit integrity.
 */
export interface Candidate {
  id: string;
  name: string;
  /** Candidate photo as a Base64 data-URL. Stored directly in Firestore. */
  photoBase64: string;
  /** e.g. "Head Prefect", "Sports Captain" */
  position: string;
  /** Reference to the parent House document ID. */
  houseId: string;
  /** Maintained exclusively via Firestore runTransaction(). Never write directly. */
  voteCount: number;
  /** Soft delete — use this instead of physically deleting the document. */
  isDeleted: boolean;
  createdAt: Timestamp;
}

/**
 * An immutable audit record written when a vote is cast.
 * Written only inside a Firestore runTransaction() — never written directly.
 */
export interface Vote {
  id: string;
  candidateId: string;
  houseId: string;
  sessionId: string;
  timestamp: Timestamp;
  electionId: string;
}

/**
 * Represents a single voting slot created by the admin.
 * State machine: ENABLED → (voter casts vote) → USED
 * Admin creates a new session document for each voter turn.
 */
export interface VotingSession {
  id: string;
  status: SessionStatus;
  enabledAt: Timestamp;
  /** Set atomically when the session transitions to USED. */
  usedAt?: Timestamp;
  electionId: string;
  /** The house this session authorizes voting for. */
  houseId: string;
}

/**
 * Represents a single election event.
 * State machine: IDLE → ACTIVE → PAUSED → ACTIVE → ENDED → (reset) → IDLE
 * totalVotes is maintained exclusively via Firestore runTransaction().
 */
export interface Election {
  id: string;
  name: string;
  status: ElectionStatus;
  startTime?: Timestamp;
  endTime?: Timestamp;
  /** Maintained exclusively via Firestore runTransaction(). Never write directly. */
  totalVotes: number;
}

/**
 * Stored in Firestore at config/admin.
 * passwordHash: bcrypt hash (min 12 rounds). Never store plain-text passwords.
 */
export interface AdminConfig {
  passwordHash: string;
  lastLogin?: Timestamp;
  createdAt: Timestamp;
}
