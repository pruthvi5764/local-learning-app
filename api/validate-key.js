/**
 * VALIDATE KEY — Phase 2 Server-Side Endpoint
 * POST /api/validate-key
 *
 * Validates and saves a user's API key to Firestore.
 * Body: { provider: 'groq'|'openai'|'gemini'|'youtube', key: string, save?: boolean }
 * Auth: Bearer <Firebase ID Token>
 */

import { verifyIdToken, getAdminDb, decryptKeyServer } from './_firebase-admin.js';
import crypto from 'crypto';

export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

    if (req.method === 'OPTIONS') return res.status(200).end();
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

    try {
        // Auth
        let uid;
        try {
            const decoded = await verifyIdToken(req.headers.authorization);
            uid = decoded.uid;
        } catch {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const { provider, key, save = false } = req.body || {};
        if (!provider || !key) {
            return res.status(400).json({ error: 'Missing provider or key' });
        }

        // Validate key by calling the real API
        let valid = false;
        let message = '';
        let metadata = {};

        if (provider === 'groq') {
            const r = await fetch('https://api.groq.com/openai/v1/models', {
                headers: { Authorization: `Bearer ${key}` },
            });
            if (r.ok) {
                const d = await r.json();
                metadata = { modelCount: d.data?.length || 0 };
                valid = true;
                message = `Groq connected — ${metadata.modelCount} models available`;
            } else {
                message = 'Invalid Groq key';
            }
        }

        else if (provider === 'openai') {
            const r = await fetch('https://api.openai.com/v1/models', {
                headers: { Authorization: `Bearer ${key}` },
            });
            if (r.ok) {
                const d = await r.json();
                metadata = { modelCount: d.data?.length || 0 };
                valid = true;
                message = `OpenAI connected — ${metadata.modelCount} models available`;
            } else {
                message = 'Invalid OpenAI key';
            }
        }

        else if (provider === 'youtube') {
            const r = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=snippet&id=Ks-_Mh1QhMc&key=${key}`);
            if (r.ok) {
                valid = true;
                message = 'YouTube API connected';
            } else {
                const d = await r.json().catch(() => ({}));
                message = d.error?.message || 'Invalid YouTube key';
            }
        }

        // If valid and save=true, encrypt and store in Firestore
        if (valid && save) {
            const salt = process.env.VITE_ENCRYPT_SALT || 'core-ai-key-vault-v1-2024';
            const derivedKey = crypto.pbkdf2Sync(uid + salt, salt, 100_000, 32, 'sha256');
            const iv = crypto.randomBytes(12);
            const cipher = crypto.createCipheriv('aes-256-gcm', derivedKey, iv);

            const encrypted = Buffer.concat([cipher.update(Buffer.from(key, 'utf8')), cipher.final()]);
            const authTag = cipher.getAuthTag();

            const combined = Buffer.concat([iv, encrypted, authTag]);
            const encryptedStr = 'enc:' + combined.toString('base64');

            const fieldMap = {
                groq: 'groqKey',
                openai: 'openaiKey',
                youtube: 'youtubeKey',
            };

            const db = getAdminDb();
            const ref = db.collection('users').doc(uid).collection('config').doc('apiKeys');
            await ref.set(
                { [fieldMap[provider]]: encryptedStr, updatedAt: Date.now() },
                { merge: true }
            );

            // Save validation status
            const statusRef = db.collection('users').doc(uid).collection('config').doc('keyStatus');
            await statusRef.set(
                {
                    [provider]: {
                        valid: true,
                        validatedAt: Date.now(),
                        ...metadata,
                    }
                },
                { merge: true }
            );
        }

        return res.status(200).json({ valid, message, metadata });

    } catch (error) {
        console.error('[validate-key] Error:', error);
        return res.status(500).json({ error: error.message });
    }
}
