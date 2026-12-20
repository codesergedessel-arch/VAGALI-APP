import { FirebaseApp, getApps, initializeApp } from 'firebase/app';
import {
  Auth,
  User,
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';

export const FIREBASE_PROJECT_ID = 'code-serge-dessel';

export interface FirebasePublicConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId?: string;
}

function readFirebaseConfig(): FirebasePublicConfig {
  const apiKey = (import.meta.env.VITE_FIREBASE_API_KEY || '').trim();
  const authDomain = (
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || `${FIREBASE_PROJECT_ID}.firebaseapp.com`
  ).trim();
  const projectId = (import.meta.env.VITE_FIREBASE_PROJECT_ID || FIREBASE_PROJECT_ID).trim();
  const storageBucket = (import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '').trim() || undefined;
  const messagingSenderId =
    (import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '').trim() || undefined;
  const appId = (import.meta.env.VITE_FIREBASE_APP_ID || '').trim() || undefined;

  return {
    apiKey,
    authDomain,
    projectId,
    storageBucket,
    messagingSenderId,
    appId,
  };
}

export function getMissingFirebaseEnvVars(): string[] {
  const cfg = readFirebaseConfig();
  const missing: string[] = [];
  if (!cfg.apiKey) missing.push('VITE_FIREBASE_API_KEY');
  if (!cfg.appId) missing.push('VITE_FIREBASE_APP_ID');
  return missing;
}

export function isFirebaseConfigured(): boolean {
  const cfg = readFirebaseConfig();
  return Boolean(cfg.apiKey && cfg.projectId && cfg.authDomain);
}

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;

function ensureFirebaseApp(): FirebaseApp | null {
  if (!isFirebaseConfigured()) return null;
  if (cachedApp) return cachedApp;

  const existing = getApps().find((a) => a.name === '[DEFAULT]');
  if (existing) {
    cachedApp = existing;
    return cachedApp;
  }

  const cfg = readFirebaseConfig();
  cachedApp = initializeApp(cfg);
  return cachedApp;
}

export function getFirebaseAuthInstance(): Auth | null {
  if (cachedAuth) return cachedAuth;
  const app = ensureFirebaseApp();
  if (!app) return null;
  cachedAuth = getAuth(app);
  // Persistance standard Firebase Auth du compte commun (jamais une preuve de droits à elle seule)
  void setPersistence(cachedAuth, browserLocalPersistence).catch(() => {
    // Ignorer si le navigateur restreint le stockage persistant
  });
  return cachedAuth;
}

export function subscribeToFirebaseAuth(callback: (user: User | null) => void): () => void {
  const auth = getFirebaseAuthInstance();
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

export async function signInWithFirebase(email: string, password: string): Promise<User> {
  const auth = getFirebaseAuthInstance();
  if (!auth) {
    throw new Error('Firebase Authentication n’est pas encore configuré.');
  }
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function signUpWithFirebase(
  email: string,
  password: string,
  displayName?: string
): Promise<User> {
  const auth = getFirebaseAuthInstance();
  if (!auth) {
    throw new Error('Firebase Authentication n’est pas encore configuré.');
  }
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (displayName && displayName.trim()) {
    await updateProfile(cred.user, { displayName: displayName.trim() }).catch(() => {
      // Non bloquant si la mise à jour du displayName échoue
    });
  }
  return cred.user;
}

export async function resetFirebasePassword(email: string): Promise<void> {
  const auth = getFirebaseAuthInstance();
  if (!auth) {
    throw new Error('Firebase Authentication n’est pas encore configuré.');
  }
  await sendPasswordResetEmail(auth, email.trim());
}

export async function signOutFromFirebase(): Promise<void> {
  const auth = getFirebaseAuthInstance();
  if (!auth) return;
  await signOut(auth);
}

export async function getCurrentFirebaseIdToken(forceRefresh = false): Promise<string | null> {
  const auth = getFirebaseAuthInstance();
  const user = auth?.currentUser;
  if (!user) return null;
  try {
    return await user.getIdToken(forceRefresh);
  } catch {
    return null;
  }
}

export function getFirebaseAuthErrorMessage(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';

  switch (code) {
    case 'auth/invalid-email':
      return 'Adresse e-mail invalide.';
    case 'auth/user-disabled':
      return 'Ce compte a été désactivé.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'E-mail ou mot de passe incorrect.';
    case 'auth/email-already-in-use':
      return 'Un compte Code Serge Dessel existe déjà avec cette adresse e-mail. Connectez-vous avec votre mot de passe habituel.';
    case 'auth/weak-password':
      return 'Mot de passe trop faible (minimum 6 caractères).';
    case 'auth/too-many-requests':
      return 'Trop de tentatives. Veuillez patienter avant de réessayer.';
    case 'auth/network-request-failed':
      return 'Erreur réseau lors de la connexion à Firebase Authentication.';
    case 'auth/operation-not-allowed':
      return 'La méthode e-mail / mot de passe n’est pas activée dans Firebase Console.';
    default:
      if (err instanceof Error && err.message) {
        return err.message;
      }
      return 'Impossible d’effectuer l’authentification Firebase.';
  }
}
