import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  signInWithPopup,
  signOut,
} from 'firebase/auth';

// Auth-only Firebase configuration for lovebirds-datingfree (Spark free plan — no billing required)
const firebaseConfig = {
  apiKey: 'AIzaSyAqiIwyh9FbfIIrXTCuLp16atmuOfDXrFs',
  authDomain: 'lovebirds-datingfree.firebaseapp.com',
  projectId: 'lovebirds-datingfree',
  storageBucket: 'lovebirds-datingfree.firebasestorage.app',
  messagingSenderId: '497634089414',
  appId: '1:497634089414:web:c53ade8be388f8a94abac7',
  measurementId: 'G-VP8D3YF33F',
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export async function signInWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

export async function signOutUser() {
  return signOut(auth);
}
