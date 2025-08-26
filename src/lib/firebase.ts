import { initializeApp, getApps, getApp, FirebaseOptions } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { FIREBASE_CONFIG } from "./config";

const firebaseConfig: FirebaseOptions = FIREBASE_CONFIG;

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const db = getFirestore(app);
const auth = getAuth(app);

const isFirebaseConfigured = Object.values(FIREBASE_CONFIG).every(Boolean);

export { app, db, auth, isFirebaseConfigured };
