/**
 * FIREBASE ADMIN — Shared Init
 * Used by all server-side Vercel API functions.
 * Requires FIREBASE_SERVICE_ACCOUNT_JSON env var in Vercel project settings.
 */

import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';

let _db = null;
let _auth = null;

function initAdmin() {
    if (getApps().length === 0) {
        let serviceAccount;
        try {
            serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '{}');
        } catch {
            throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON is missing or malformed in environment variables.');
        }

        initializeApp({ credential: cert(serviceAccount) });
    }

    _db = getFirestore();
    _auth = getAuth();
}

export function getAdminDb() {
    if (!_db) initAdmin();
    return _db;
}

export function getAdminAuth() {
    if (!_auth) initAdmin();
    return _auth;
}

/**
 * Verify a Firebase ID token from the Authorization header.
 * Returns the decoded token (contains uid, email, etc.)
 */
export async function verifyIdToken(authHeader) {
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        throw new Error('Missing or invalid Authorization header');
    }
    const token = authHeader.slice(7);
    const adminAuth = getAdminAuth();
    return adminAuth.verifyIdToken(token);
}

/**
 * Fetch and decrypt a user's API key from Firestore.
 * NOTE: Server-side — keys are stored encrypted; decryption is done client-side.
 * Server fetches the raw encrypted value and passes it to the real API call
 * after its own decryption step (using the same VITE_ENCRYPT_SALT).
 */
export async function getUserApiKeys(uid) {
    const db = getAdminDb();
    const ref = db.collection('users').doc(uid).collection('config').doc('apiKeys');
    const snap = await ref.get();
    if (!snap.exists) return {};
    return snap.data() || {};
}

// ─── Server-side AES-GCM Decryption ─────────────────────────────────────────
// Mirror of the client-side Web Crypto implementation using Node's crypto module

import crypto from 'crypto';

function deriveKeySync(uid) {
    const salt = process.env.VITE_ENCRYPT_SALT || 'core-ai-key-vault-v1-2024';
    return crypto.pbkdf2Sync(uid + salt, salt, 100_000, 32, 'sha256');
}

export function decryptKeyServer(encrypted, uid) {
    if (!encrypted || !encrypted.startsWith('enc:')) return encrypted;
    try {
        const combined = Buffer.from(encrypted.slice(4), 'base64');
        const iv = combined.slice(0, 12);
        const ciphertext = combined.slice(12, combined.length - 16);
        const authTag = combined.slice(combined.length - 16);
        const key = deriveKeySync(uid);

        const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
        decipher.setAuthTag(authTag);

        const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
        return decrypted.toString('utf8');
    } catch {
        return null; // Decryption failed
    }
}
