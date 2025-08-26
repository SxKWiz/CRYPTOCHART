import { initializeApp, getApps, getApp, FirebaseOptions } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { FIREBASE_CONFIG } from "./config";

const firebaseConfig: FirebaseOptions = FIREBASE_CONFIG;

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const db = getFirestore(app);

const isFirebaseConfigured = Object.values(FIREBASE_CONFIG).every(Boolean);

export { app, db, isFirebaseConfigured };
