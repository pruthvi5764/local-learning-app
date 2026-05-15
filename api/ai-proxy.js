/**
 * AI PROXY — Phase 2 Server-Side Endpoint
 * POST /api/ai-proxy
 *
 * Accepts: { prompt, provider, model, images?, systemPrompt? }
 * Auth:    Bearer <Firebase ID Token>
 *
 * Flow:
 *  1. Verify Firebase ID token
 *  2. Fetch user's encrypted API keys from Firestore
 *  3. Decrypt the relevant key server-side
 *  4. Forward request to Groq / OpenAI / Gemini
 *  5. Return response to client
 */

import { verifyIdToken, getUserApiKeys, decryptKeyServer } from './_firebase-admin.js';

export const config = {
    maxDuration: 60, // Allow up to 60s for large AI responses
};

export default async function handler(req, res) {
    // CORS headers
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

    if (req.method === 'OPTIONS') return res.status(200).end();
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

    try {
        // ── Step 1: Auth ──────────────────────────────────────────────────────
        let uid;
        try {
            const decoded = await verifyIdToken(req.headers.authorization);
            uid = decoded.uid;
        } catch (authErr) {
            return res.status(401).json({ error: 'Unauthorized: ' + authErr.message });
        }

        // ── Step 2: Extract Request Body ──────────────────────────────────────
        const { prompt, provider = 'groq', model, images = [], systemPrompt } = req.body || {};

        if (!prompt) {
            return res.status(400).json({ error: 'Missing required field: prompt' });
        }

        // ── Step 3: Fetch & Decrypt User Keys ─────────────────────────────────
        const encryptedKeys = await getUserApiKeys(uid);

        const keyMap = {
            groq: encryptedKeys.groqKey,
            openai: encryptedKeys.openaiKey,
        };

        const encryptedKey = keyMap[provider];
        if (!encryptedKey) {
            return res.status(400).json({
                error: `No ${provider} API key configured. Please add one in your Profile.`,
                code: 'KEY_MISSING',
                provider
            });
        }

        const apiKey = decryptKeyServer(encryptedKey, uid);
        if (!apiKey) {
            return res.status(500).json({ error: 'Key decryption failed. Please re-save your API key.' });
        }

        // ── Step 4: Forward to AI Provider ────────────────────────────────────
        let result;

        if (provider === 'groq') {
            result = await callGroq(prompt, apiKey, model, images, systemPrompt);
        } else if (provider === 'openai') {
            result = await callOpenAI(prompt, apiKey, model, images, systemPrompt);
        } else {
            return res.status(400).json({ error: `Unsupported provider: ${provider}` });
        }

        return res.status(200).json({ result });

    } catch (error) {
        console.error('[ai-proxy] Error:', error);
        return res.status(500).json({
            error: error.message || 'Internal server error',
            provider: req.body?.provider
        });
    }
}

// ── Provider Implementations ──────────────────────────────────────────────────

async function callGroq(prompt, apiKey, model = 'llama-3.3-70b-versatile', images = [], systemPrompt) {
    const modelsToTry = [
        images.length > 0 ? 'llama-3.2-11b-vision-preview' : model,
        'llama-3.1-8b-instant',
        'llama-3.3-70b-versatile',
    ].filter(Boolean);

    let userContent = images.length > 0
        ? [
            { type: 'text', text: prompt },
            { type: 'image_url', image_url: { url: images[0] } }
          ]
        : prompt;

    const messages = [];
    if (systemPrompt) messages.push({ role: 'system', content: systemPrompt });
    messages.push({ role: 'user', content: userContent });

    for (const m of [...new Set(modelsToTry)]) {
        try {
            const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiKey}`,
                },
                body: JSON.stringify({
                    model: m,
                    messages,
                    temperature: 0.7,
                    max_tokens: 4096,
                }),
            });

            if (!response.ok) {
                const err = await response.text();
                throw new Error(`Groq (${m}): ${err}`);
            }

            const data = await response.json();
            return data.choices[0].message.content;
        } catch (err) {
            console.warn(`[ai-proxy] Groq model ${m} failed:`, err.message);
        }
    }

    throw new Error('All Groq models failed');
}

async function callOpenAI(prompt, apiKey, model = 'gpt-4o', images = [], systemPrompt) {
    const messages = [];
    if (systemPrompt) messages.push({ role: 'system', content: systemPrompt });

    const userContent = images.length > 0
        ? [
            { type: 'text', text: prompt },
            ...images.map(img => ({ type: 'image_url', image_url: { url: img } }))
          ]
        : prompt;

    messages.push({ role: 'user', content: userContent });

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
            model: model || 'gpt-4o',
            messages,
            temperature: 0.7,
            max_tokens: 4096,
        }),
    });

    if (!response.ok) {
        const err = await response.text();
        throw new Error(`OpenAI error: ${err}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
}
