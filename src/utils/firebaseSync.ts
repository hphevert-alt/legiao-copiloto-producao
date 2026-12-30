import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  User,
  getAuth,
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getFirestore,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { AppState } from '../types';

export const ALLOWED_EMAIL = 'hevertsantospereira@gmail.com';
export const PERF7D_STORAGE_KEY = 'legiao-perf7d-v2';
export const PERF7D_CHANGED_EVENT = 'legiao-perf7d-changed';
export const PERF7D_REMOTE_EVENT = 'legiao-perf7d-remote';
export const SYNC_META_KEY = 'legiao_copiloto_sync_meta_v1';

const firebaseConfig = {
  apiKey: 'AIzaSyAQoOGcnHvZtgqgqrCPex-3Qz1tQEi0Tmc',
  authDomain: 'legiao-copiloto.firebaseapp.com',
  projectId: 'legiao-copiloto',
  storageBucket: 'legiao-copiloto.firebasestorage.app',
  messagingSenderId: '50451413169',
  appId: '1:50451413169:web:05f03473d01c899cb88a90',
};

export interface SyncMeta {
  uid: string;
  updatedAt: string;
}

export interface SyncPayload {
  state: AppState;
  perf7d: unknown[];
  updatedAt: string;
}

function getFirebaseServices() {
  const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app);
  return { app, auth, db };
}

function createGoogleProvider() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({
    login_hint: ALLOWED_EMAIL,
  });
  return provider;
}

export function isAuthorizedUser(user: User | null): boolean {
  if (!user || !user.email) return false;
  return user.email.toLowerCase() === ALLOWED_EMAIL && user.emailVerified;
}

export function readSyncMeta(): SyncMeta | null {
  try {
    const raw = window.localStorage.getItem(SYNC_META_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SyncMeta>;
    if (
      parsed &&
      typeof parsed.uid === 'string' &&
      parsed.uid &&
      typeof parsed.updatedAt === 'string' &&
      parsed.updatedAt
    ) {
      return { uid: parsed.uid, updatedAt: parsed.updatedAt };
    }
    return null;
  } catch {
    return null;
  }
}

export function writeSyncMeta(meta: SyncMeta): void {
  try {
    window.localStorage.setItem(SYNC_META_KEY, JSON.stringify(meta));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function readLocalPerf7d(): unknown[] {
  try {
    const raw = window.localStorage.getItem(PERF7D_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeLocalPerf7d(rows: unknown[]): void {
  try {
    const safeRows = Array.isArray(rows) ? rows : [];
    window.localStorage.setItem(PERF7D_STORAGE_KEY, JSON.stringify(safeRows));
    window.dispatchEvent(new CustomEvent(PERF7D_REMOTE_EVENT));
  } catch {
    // Ignore storage quota errors silently
  }
}

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(canonicalize);
  }
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(record).sort()) {
      const nextVal = record[key];
      if (nextVal !== undefined) {
        sorted[key] = canonicalize(nextVal);
      }
    }
    return sorted;
  }
  return value;
}

export function computeSyncContentHash(data: { state: AppState; perf7d: unknown[] }): string {
  return JSON.stringify(canonicalize({ state: data.state, perf7d: data.perf7d }));
}

export function areSyncPayloadsEqual(
  a: { state: AppState; perf7d: unknown[] },
  b: { state: AppState; perf7d: unknown[] }
): boolean {
  return computeSyncContentHash(a) === computeSyncContentHash(b);
}

function sanitizeForFirestore<T>(value: T): T {
  // Firestore rejects undefined values inside objects/arrays.
  return JSON.parse(JSON.stringify(value)) as T;
}

function parseSnapshotPayload(raw: unknown): SyncPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const docData = raw as Partial<SyncPayload>;
  if (!docData.state || typeof docData.state !== 'object') return null;
  return {
    state: docData.state as AppState,
    perf7d: Array.isArray(docData.perf7d) ? docData.perf7d : [],
    updatedAt: typeof docData.updatedAt === 'string' ? docData.updatedAt : '',
  };
}

export function watchAuth(
  onUser: (user: User | null) => void,
  onError?: (err: unknown) => void
): () => void {
  const { auth } = getFirebaseServices();

  getRedirectResult(auth).catch((err) => {
    onError?.(err);
  });

  return onAuthStateChanged(auth, onUser, (err) => {
    onError?.(err);
  });
}

const POPUP_FALLBACK_CODES = new Set([
  'auth/popup-blocked',
  'auth/popup-closed-by-user',
  'auth/cancelled-popup-request',
  'auth/operation-not-supported-in-this-environment',
]);

export async function signInWithGoogle(): Promise<User | null> {
  const { auth } = getFirebaseServices();
  const provider = createGoogleProvider();

  try {
    const result = await signInWithPopup(auth, provider);
    return result.user;
  } catch (err) {
    const code =
      err && typeof err === 'object' && 'code' in err ? String((err as { code: unknown }).code) : '';
    if (POPUP_FALLBACK_CODES.has(code)) {
      await signInWithRedirect(auth, provider);
      return null;
    }
    throw err;
  }
}

export async function signOutFirebase(): Promise<void> {
  const { auth } = getFirebaseServices();
  await signOut(auth);
}

export async function fetchSyncPayload(uid: string): Promise<SyncPayload | null> {
  const { db } = getFirebaseServices();
  const ref = doc(db, 'users', uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  return parseSnapshotPayload(snap.data());
}

export function watchSyncPayload(
  uid: string,
  onRemote: (payload: SyncPayload | null, hasPendingWrites: boolean) => void,
  onError?: (err: unknown) => void
): () => void {
  const { db } = getFirebaseServices();
  const ref = doc(db, 'users', uid);

  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onRemote(null, snap.metadata.hasPendingWrites);
        return;
      }
      onRemote(parseSnapshotPayload(snap.data()), snap.metadata.hasPendingWrites);
    },
    (err) => {
      onError?.(err);
    }
  );
}

export async function pushSyncPayload(uid: string, payload: SyncPayload): Promise<void> {
  const { db } = getFirebaseServices();
  const ref = doc(db, 'users', uid);
  await setDoc(ref, {
    state: sanitizeForFirestore(payload.state),
    perf7d: sanitizeForFirestore(payload.perf7d),
    updatedAt: payload.updatedAt,
    serverUpdatedAt: serverTimestamp(),
  });
}
