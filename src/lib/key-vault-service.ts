/**
 * KEY VAULT SERVICE — Phase 1
 * Encrypts API keys with AES-256-GCM using Web Crypto API
 * Persists encrypted keys to Firestore under users/{uid}/config/apiKeys
 */

import { db } from './firebase';
import { doc, setDoc, getDoc, updateDoc, deleteField } from 'firebase/firestore';

// ─── Encryption Utilities ────────────────────────────────────────────────────

const ALGORITHM = 'AES-GCM';
const KEY_LENGTH = 256;

async function deriveEncryptionKey(uid: string): Promise<CryptoKey> {
    const salt = import.meta.env.VITE_ENCRYPT_SALT || 'core-ai-key-vault-v1-2024';
    const rawKey = new TextEncoder().encode(uid + salt);

    const keyMaterial = await crypto.subtle.importKey(
        'raw', rawKey, { name: 'PBKDF2' }, false, ['deriveKey']
    );

    return crypto.subtle.deriveKey(
        {
            name: 'PBKDF2',
            salt: new TextEncoder().encode(salt),
            iterations: 100_000,
            hash: 'SHA-256',
        },
        keyMaterial,
        { name: ALGORITHM, length: KEY_LENGTH },
        false,
        ['encrypt', 'decrypt']
    );
}

async function encryptValue(plaintext: string, uid: string): Promise<string> {
    if (!plaintext) return '';
    const key = await deriveEncryptionKey(uid);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encoded = new TextEncoder().encode(plaintext);

    const ciphertext = await crypto.subtle.encrypt({ name: ALGORITHM, iv }, key, encoded);

    const combined = new Uint8Array(iv.byteLength + ciphertext.byteLength);
    combined.set(iv, 0);
    combined.set(new Uint8Array(ciphertext), iv.byteLength);

    return 'enc:' + btoa(String.fromCharCode(...combined));
}

async function decryptValue(encrypted: string, uid: string): Promise<string> {
    if (!encrypted || !encrypted.startsWith('enc:')) return encrypted;
    try {
        const key = await deriveEncryptionKey(uid);
        const combined = Uint8Array.from(atob(encrypted.slice(4)), c => c.charCodeAt(0));
        const iv = combined.slice(0, 12);
        const ciphertext = combined.slice(12);

        const decrypted = await crypto.subtle.decrypt({ name: ALGORITHM, iv }, key, ciphertext);
        return new TextDecoder().decode(decrypted);
    } catch {
        return ''; // Decryption failed (wrong key or corrupted data)
    }
}

// ─── Public Types ────────────────────────────────────────────────────────────

export interface ApiKeyVault {
    groqKey?: string;
    openaiKey?: string;
    youtubeKey?: string;
    youtubeOAuthToken?: string;
    youtubeOAuthEmail?: string;
    youtubeTokenExpiry?: number;
    updatedAt?: number;
}

export interface KeyValidationStatus {
    groq: 'connected' | 'missing' | 'invalid' | 'validating';
    openai: 'connected' | 'missing' | 'invalid' | 'validating';
    youtube: 'connected' | 'missing' | 'invalid' | 'validating';
}

export type ProviderKey = 'groq' | 'openai' | 'youtube';

// ─── Firestore CRUD ──────────────────────────────────────────────────────────

/**
 * Encrypts and saves API keys to Firestore for a user.
 * Only provided keys are updated (merge: true).
 */
export async function saveApiKeys(uid: string, keys: Partial<ApiKeyVault>): Promise<void> {
    const encrypted: Record<string, any> = { updatedAt: Date.now() };

    for (const [field, value] of Object.entries(keys)) {
        if (field === 'updatedAt') continue;
        if (typeof value === 'string' && value) {
            // Encrypt string keys/tokens
            encrypted[field] = await encryptValue(value, uid);
        } else if (typeof value === 'number' || typeof value === 'string') {
            // Pass through numbers (like expiry) or empty strings (for deletion)
            encrypted[field] = value;
        }
    }

    const ref = doc(db, 'users', uid, 'config', 'apiKeys');
    await setDoc(ref, encrypted, { merge: true });
    console.log('🔐 Key Vault: Keys saved to Firestore.');
}

/**
 * Loads and decrypts API keys from Firestore for a user.
 */
export async function loadApiKeys(uid: string): Promise<ApiKeyVault> {
    const ref = doc(db, 'users', uid, 'config', 'apiKeys');
    const snap = await getDoc(ref);

    if (!snap.exists()) return {};

    const data = snap.data();
    const decrypted: ApiKeyVault = {};

    for (const [field, value] of Object.entries(data)) {
        if (field === 'updatedAt' || field === 'youtubeTokenExpiry') {
            (decrypted as any)[field] = value as number;
            continue;
        }
        if (typeof value === 'string') {
            if (value.startsWith('enc:')) {
                (decrypted as any)[field] = await decryptValue(value, uid);
            } else {
                (decrypted as any)[field] = value; // Pass through unencrypted strings like email
            }
        }
    }

    console.log('🔓 Key Vault: Keys loaded from Firestore.');
    return decrypted;
}

/**
 * Removes a single API key from Firestore.
 */
export async function deleteApiKey(uid: string, keyField: keyof ApiKeyVault): Promise<void> {
    const ref = doc(db, 'users', uid, 'config', 'apiKeys');
    await updateDoc(ref, { [keyField]: deleteField() });
    console.log(`🗑️ Key Vault: Deleted ${keyField} from Firestore.`);
}

// ─── Smart Key Detection ─────────────────────────────────────────────────────

/**
 * Auto-detects the API provider from the key prefix.
 * gsk_ → Groq
 * sk-  → OpenAI
 * AIzaSy → YouTube
 */
export function detectKeyProvider(key: string): ProviderKey | null {
    const trimmed = key.trim();
    if (trimmed.startsWith('gsk_')) return 'groq';
    if (trimmed.startsWith('sk-')) return 'openai';
    if (trimmed.startsWith('AIzaSy')) return 'youtube'; 
    return null;
}

/**
 * Returns which providers currently have keys set.
 */
export function getKeyStatus(vault: ApiKeyVault): Record<ProviderKey, boolean> {
    return {
        groq: !!vault.groqKey,
        openai: !!vault.openaiKey,
        youtube: !!vault.youtubeKey,
    };
}

// ─── Live Key Validation (Client-side) ───────────────────────────────────────

/**
 * Validates a single API key by making a minimal real API call.
 * Returns status and metadata (e.g., available model count).
 */
export async function validateApiKey(
    provider: ProviderKey,
    key: string
): Promise<{ valid: boolean; message: string; metadata?: any }> {
    if (!key) return { valid: false, message: 'Key is empty' };

    try {
        if (provider === 'groq') {
            const res = await fetch('https://api.groq.com/openai/v1/models', {
                headers: { Authorization: `Bearer ${key}` },
            });
            if (res.ok) {
                const data = await res.json();
                const modelCount = data.data?.length ?? 0;
                return { valid: true, message: `✅ Groq connected — ${modelCount} models unlocked`, metadata: { modelCount } };
            }
            const err = await res.json().catch(() => ({}));
            return { valid: false, message: `❌ Invalid Groq key: ${err.error?.message || res.statusText}` };
        }

        if (provider === 'openai') {
            const res = await fetch('https://api.openai.com/v1/models', {
                headers: { Authorization: `Bearer ${key}` },
            });
            if (res.ok) {
                const data = await res.json();
                const modelCount = data.data?.length ?? 0;
                return { valid: true, message: `✅ OpenAI connected — ${modelCount} models available`, metadata: { modelCount } };
            }
            return { valid: false, message: '❌ Invalid OpenAI key' };
        }

        if (provider === 'youtube') {
            const url = `https://www.googleapis.com/youtube/v3/videos?part=snippet&id=Ks-_Mh1QhMc&key=${key}`;
            const res = await fetch(url);
            if (res.ok) {
                return { valid: true, message: '✅ YouTube Data API connected', metadata: {} };
            }
            const err = await res.json().catch(() => ({}));
            return { valid: false, message: `❌ Invalid YouTube key: ${err.error?.message || res.statusText}` };
        }

        return { valid: false, message: 'Unknown provider' };
    } catch (error: any) {
        return { valid: false, message: `❌ Network error: ${error.message}` };
    }
}
