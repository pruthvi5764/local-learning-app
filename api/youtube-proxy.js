/**
 * YOUTUBE PROXY — Phase 2 Server-Side Endpoint
 * GET /api/youtube-proxy?action=search&query=...
 * GET /api/youtube-proxy?action=metadata&videoId=...
 * GET /api/youtube-proxy?action=shorts&query=...
 * GET /api/youtube-proxy?action=validate&key=... (for validation only)
 *
 * Auth: Bearer <Firebase ID Token>
 */

import { verifyIdToken, getUserApiKeys, decryptKeyServer } from './_firebase-admin.js';

const YOUTUBE_SEARCH_URL = 'https://www.googleapis.com/youtube/v3/search';
const YOUTUBE_VIDEOS_URL = 'https://www.googleapis.com/youtube/v3/videos';
const YOUTUBE_PLAYLIST_URL = 'https://www.googleapis.com/youtube/v3/playlistItems';

export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

    if (req.method === 'OPTIONS') return res.status(200).end();
    if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

    const { action, query, videoId, maxResults = '10', duration = 'medium', pageToken, playlistId } = req.query;

    try {
        // ── Step 1: Auth ──────────────────────────────────────────────────────
        let uid;
        try {
            const decoded = await verifyIdToken(req.headers.authorization);
            uid = decoded.uid;
        } catch {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        // ── Step 2: Get YouTube Key ───────────────────────────────────────────
        const encryptedKeys = await getUserApiKeys(uid);
        if (!encryptedKeys.youtubeKey) {
            return res.status(400).json({ error: 'YouTube API key not configured', code: 'KEY_MISSING' });
        }

        const apiKey = decryptKeyServer(encryptedKeys.youtubeKey, uid);
        if (!apiKey) {
            return res.status(500).json({ error: 'YouTube key decryption failed' });
        }

        // ── Step 3: Execute Action ────────────────────────────────────────────
        if (action === 'search') {
            if (!query) return res.status(400).json({ error: 'Missing query parameter' });

            const searchParams = new URLSearchParams({
                part: 'snippet',
                q: `${query} tutorial learn`,
                type: 'video',
                maxResults: maxResults.toString(),
                order: 'relevance',
                videoDuration: duration,
                videoDefinition: 'high',
                videoEmbeddable: 'true',
                key: apiKey,
            });
            if (pageToken) searchParams.set('pageToken', pageToken);

            const searchRes = await fetch(`${YOUTUBE_SEARCH_URL}?${searchParams}`);
            if (!searchRes.ok) {
                const err = await searchRes.json();
                return res.status(searchRes.status).json({ error: err.error?.message || 'YouTube search failed' });
            }

            const searchData = await searchRes.json();
            const videoIds = (searchData.items || []).map(i => i.id.videoId).join(',');

            let statsData = { items: [] };
            if (videoIds) {
                const statsParams = new URLSearchParams({
                    part: 'statistics,contentDetails',
                    id: videoIds,
                    key: apiKey,
                });
                const statsRes = await fetch(`${YOUTUBE_VIDEOS_URL}?${statsParams}`);
                if (statsRes.ok) statsData = await statsRes.json();
            }

            return res.status(200).json({
                items: searchData.items || [],
                stats: statsData.items || [],
                nextPageToken: searchData.nextPageToken,
            });
        }

        if (action === 'metadata') {
            if (!videoId) return res.status(400).json({ error: 'Missing videoId' });

            const params = new URLSearchParams({
                part: 'snippet,statistics,contentDetails',
                id: videoId,
                key: apiKey,
            });

            const metaRes = await fetch(`${YOUTUBE_VIDEOS_URL}?${params}`);
            if (!metaRes.ok) return res.status(metaRes.status).json({ error: 'YouTube metadata fetch failed' });

            const metaData = await metaRes.json();
            return res.status(200).json({ items: metaData.items || [] });
        }

        if (action === 'shorts') {
            if (!query) return res.status(400).json({ error: 'Missing query' });

            const params = new URLSearchParams({
                part: 'snippet',
                q: `${query} #Shorts educational`,
                type: 'video',
                maxResults: maxResults.toString(),
                order: 'relevance',
                videoDuration: 'short',
                videoEmbeddable: 'true',
                key: apiKey,
            });
            if (pageToken) params.set('pageToken', pageToken);

            const res2 = await fetch(`${YOUTUBE_SEARCH_URL}?${params}`);
            const data = await res2.json();
            return res.status(200).json({ items: data.items || [], nextPageToken: data.nextPageToken });
        }

        if (action === 'playlist') {
            if (!playlistId) return res.status(400).json({ error: 'Missing playlistId' });

            const params = new URLSearchParams({
                part: 'snippet,contentDetails',
                playlistId,
                maxResults: maxResults.toString(),
                key: apiKey,
            });

            const pRes = await fetch(`${YOUTUBE_PLAYLIST_URL}?${params}`);
            const pData = await pRes.json();
            return res.status(200).json({ items: pData.items || [] });
        }

        return res.status(400).json({ error: `Unknown action: ${action}` });

    } catch (error) {
        console.error('[youtube-proxy] Error:', error);
        return res.status(500).json({ error: error.message });
    }
}
