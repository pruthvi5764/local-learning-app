
import { initializeApp } from "firebase/app";
import { 
    getAuth, 
    indexedDBLocalPersistence, 
    setPersistence,
    sendSignInLinkToEmail,
    isSignInWithEmailLink,
    signInWithEmailLink,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    sendPasswordResetEmail
} from "firebase/auth";
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from "firebase/firestore";
import { Capacitor } from "@capacitor/core";

const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export { 
    sendSignInLinkToEmail, 
    isSignInWithEmailLink, 
    signInWithEmailLink,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    sendPasswordResetEmail
};

// Enable indexedDB persistence specifically for better mobile/Capacitor reliability
setPersistence(auth, indexedDBLocalPersistence).catch(err => {
    console.error("Auth Persistence Error:", err);
});

const isNative = Capacitor.isNativePlatform(); // true on Android / iOS

// Use initializeFirestore to configure settings
// On native Android there is only ONE WebView, no multi-tab manager needed
export const db = initializeFirestore(app, {
    localCache: persistentLocalCache({
        // Multi-tab only makes sense on web (multiple browser tabs)
        ...(isNative ? {} : { tabManager: persistentMultipleTabManager() }),
    }),
    experimentalForceLongPolling: true, // Forces HTTP—prevents QUIC/WebSocket errors on both web + Android
});
