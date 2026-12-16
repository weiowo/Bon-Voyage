// Sign-in helpers shared by the sign-in dialog: Google, email/password, and the
// `users/{uid}` profile document every account needs.
import {
  GoogleAuthProvider, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signInWithCredential, signInWithPopup, updateProfile, type User,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import type { MessageKey } from '@/lib/i18n';
import db, { auth } from '../utils/firebase-init';

const DEFAULT_PHOTOS = [
  'https://firebasestorage.googleapis.com/v0/b/bonvoyage-f5e7d.appspot.com/o/profileImages%2Fmember2.png?alt=media&token=3f2c8df6-0218-4ef9-98ec-a78571c30454',
  'https://firebasestorage.googleapis.com/v0/b/bonvoyage-f5e7d.appspot.com/o/profileImages%2Fmember3.png?alt=media&token=4fe1a116-db4b-42d5-9d13-99e7ae0906c9',
  'https://firebasestorage.googleapis.com/v0/b/bonvoyage-f5e7d.appspot.com/o/profileImages%2Fmember4.png?alt=media&token=f27ddde3-30ef-4480-b89c-a1cca3679f88',
  'https://firebasestorage.googleapis.com/v0/b/bonvoyage-f5e7d.appspot.com/o/profileImages%2Fmember5.png?alt=media&token=1f30b87c-c96c-4b66-9ea2-6997ab6f6594',
  'https://firebasestorage.googleapis.com/v0/b/bonvoyage-f5e7d.appspot.com/o/profileImages%2Fmember6.png?alt=media&token=8addba16-c4a8-44c0-864a-1b8f59f2884e',
  'https://firebasestorage.googleapis.com/v0/b/bonvoyage-f5e7d.appspot.com/o/profileImages%2Fmember7.png?alt=media&token=94cba2ac-36f4-46c9-88d7-c66bf84fe64e',
];

const randomPhoto = () => DEFAULT_PHOTOS[Math.floor(Math.random() * DEFAULT_PHOTOS.length)];

/** Creates `users/{uid}` on first sign-in; existing profiles are left alone. */
async function ensureUserDoc(user: User, name: string, photoUrl: string) {
  const ref = doc(db, 'users', user.uid);
  if ((await getDoc(ref)).exists()) return;
  await setDoc(ref, {
    user_id: user.uid,
    email: user.email,
    name,
    photo_url: photoUrl,
    owned_schedule_ids: [],
    owned_article_ids: [],
    loved_attraction_ids: [],
    loved_article_ids: [],
  });
}

/** The slice of @capacitor-firebase/authentication this site calls when it runs inside the app. */
interface NativeAuth {
  signInWithGoogle: () => Promise<{ credential?: { idToken?: string; accessToken?: string } }>;
}

interface AppBridge {
  isNativePlatform?: () => boolean;
  Plugins?: { FirebaseAuthentication?: NativeAuth };
}

/** Defined only inside the Bon Voyage app; browsers always get the popup. */
function nativeAuth(): NativeAuth | undefined {
  const bridge = (window as unknown as { Capacitor?: AppBridge }).Capacitor;
  return bridge?.isNativePlatform?.() ? bridge.Plugins?.FirebaseAuthentication : undefined;
}

/** Google refuses popups in embedded web views, so the app signs in natively. */
async function nativeGoogleUser(plugin: NativeAuth) {
  const { credential } = await plugin.signInWithGoogle().catch((error: Error) => {
    // Closing the account picker is not an error worth showing.
    if (/cancel/i.test(error.message)) {
      throw Object.assign(error, { code: 'auth/popup-closed-by-user' });
    }
    throw error;
  });
  const googleCredential = GoogleAuthProvider
    .credential(credential?.idToken, credential?.accessToken);
  const { user } = await signInWithCredential(auth, googleCredential);
  return user;
}

async function popupGoogleUser() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const { user } = await signInWithPopup(auth, provider);
  return user;
}

export async function signInWithGoogle() {
  const plugin = nativeAuth();
  const user = plugin ? await nativeGoogleUser(plugin) : await popupGoogleUser();
  await ensureUserDoc(user, user.displayName ?? user.email?.split('@')[0] ?? '', user.photoURL ?? randomPhoto());
  return user;
}

export async function signInWithEmail(email: string, password: string) {
  const { user } = await signInWithEmailAndPassword(auth, email, password);
  return user;
}

export async function signUpWithEmail(name: string, email: string, password: string) {
  const { user } = await createUserWithEmailAndPassword(auth, email, password);
  const photoURL = randomPhoto();
  await updateProfile(user, { displayName: name, photoURL });
  await ensureUserDoc(user, name, photoURL);
  return user;
}

/** Friendly message for a Firebase Auth error; undefined when the user just closed the popup. */
export function authErrorKey(error: unknown): MessageKey | undefined {
  const code = (error as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return undefined;
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
    case 'auth/invalid-login-credentials':
      return 'auth.error.invalid';
    case 'auth/email-already-in-use':
      return 'auth.error.emailInUse';
    case 'auth/weak-password':
      return 'auth.error.weakPassword';
    case 'auth/invalid-email':
      return 'auth.error.invalidEmail';
    case 'auth/popup-blocked':
      return 'auth.error.popup';
    case 'auth/unauthorized-domain':
    case 'auth/operation-not-allowed':
      return 'auth.error.google';
    case 'auth/too-many-requests':
      return 'auth.error.tooMany';
    default:
      return 'auth.error.generic';
  }
}
