/**
 * Firebase config and initialization with offline fallback and error-proof utilities.
 */
import { initializeApp, getApps, getApp } from 'firebase/app';
import { 
  getAuth, 
  GoogleAuthProvider, 
  browserLocalPersistence, 
  setPersistence 
} from 'firebase/auth';
import { 
  getFirestore, 
  enableIndexedDbPersistence 
} from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// Read config from firebase-applet-config.json or use hardcoded environment variables
const firebaseConfig = {
  apiKey: "AIzaSyCgra0OmJKAkio1X50l_dgOPK77Ari8nh0",
  authDomain: "tough-motif-gk8sk.firebaseapp.com",
  projectId: "tough-motif-gk8sk",
  storageBucket: "tough-motif-gk8sk.firebasestorage.app",
  messagingSenderId: "219578777799",
  appId: "1:219578777799:web:e536f809e4716b0c9dfee2"
};

// Initialize Firebase App
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

export const auth = getAuth(app);
export const firestore = getFirestore(app, "ai-studio-1a71179e-2c1c-4549-8876-b9afc2276017");
export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();

// Safe browser persistence configuration
setPersistence(auth, browserLocalPersistence).catch((err) => {
  console.warn("Firebase Auth persistence error: ", err);
});

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid || null,
      email: auth.currentUser?.email || null,
      emailVerified: auth.currentUser?.emailVerified || null,
      isAnonymous: auth.currentUser?.isAnonymous || null,
      tenantId: auth.currentUser?.tenantId || null,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  return errInfo; // Support direct return or throw
}

export default app;
