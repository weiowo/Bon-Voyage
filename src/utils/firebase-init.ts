// Import the functions you need from the SDKs you need
import { initializeApp } from 'firebase/app';
import { enableMultiTabIndexedDbPersistence, getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getAuth } from 'firebase/auth';
import guardFirestoreCache from './firestore-cache-guard';

// import { getAnalytics } from 'firebase/analytics';

// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  // Statically generated pages (the blog) load this module while the site is built, and CI
  // has no Firebase settings: getAuth() throws on an empty key, so build with a placeholder.
  // In a browser a missing key is reported below.
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || 'missing-firebase-api-key',
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

// Initialize Firebase
if (typeof window !== 'undefined' && !process.env.NEXT_PUBLIC_FIREBASE_API_KEY) {
  // eslint-disable-next-line no-console
  console.error('NEXT_PUBLIC_FIREBASE_API_KEY is not set; sign-in and data will not work.');
}
export const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
// Keep Firestore data on the device so trips already opened still load
// offline (the installed app is often used while travelling). Fails quietly
// where IndexedDB is unavailable, e.g. some private windows.
if (typeof window !== 'undefined') {
  guardFirestoreCache();
  enableMultiTabIndexedDbPersistence(db).catch(() => {});
}
export const storage = getStorage(app);
export const auth = getAuth(app);

export default db;
