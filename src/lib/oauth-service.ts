/**
 * OAuth Service for YouTube API
 * Handles Google OAuth 2.0 authentication for YouTube Data API access
 */

const OAUTH_CLIENT_ID = import.meta.env.VITE_GOOGLE_OAUTH_CLIENT_ID;
const OAUTH_REDIRECT_URI = import.meta.env.VITE_OAUTH_REDIRECT_URI || `${window.location.origin}/oauth/callback`;
const OAUTH_SCOPES = [
    'https://www.googleapis.com/auth/youtube.force-ssl',
    'https://www.googleapis.com/auth/youtube.readonly'
];

const TOKEN_STORAGE_KEY = 'youtube_oauth_token';
const REFRESH_TOKEN_KEY = 'youtube_refresh_token';

export interface OAuthToken {
    access_token: string;
    refresh_token?: string;
    expires_in: number;
    token_type: string;
    scope: string;
    expires_at: number; // Calculated timestamp
}

/**
 * Check if OAuth is configured
 */
export function isOAuthConfigured(): boolean {
    return !!OAUTH_CLIENT_ID;
}

/**
 * Generate OAuth authorization URL
 */
export function getAuthorizationUrl(): string {
    if (!OAUTH_CLIENT_ID) {
        throw new Error('OAuth client ID not configured');
    }

    const params = new URLSearchParams({
        client_id: OAUTH_CLIENT_ID,
        redirect_uri: OAUTH_REDIRECT_URI,
        response_type: 'token',
        scope: OAUTH_SCOPES.join(' '),
        include_granted_scopes: 'true',
        state: generateState()
    });

    return `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
}

/**
 * Generate random state for CSRF protection
 */
function generateState(): string {
    const state = crypto.randomUUID();
    sessionStorage.setItem('oauth_state', state);
    return state;
}

/**
 * Validate state parameter
 */
function validateState(state: string): boolean {
    const savedState = sessionStorage.getItem('oauth_state');
    sessionStorage.removeItem('oauth_state');
    return state === savedState;
}

/**
 * Parse OAuth callback URL
 */
export function parseOAuthCallback(url: string): OAuthToken | null {
    try {
        const hash = new URL(url).hash.substring(1);
        const params = new URLSearchParams(hash);

        const accessToken = params.get('access_token');
        const state = params.get('state');
        const expiresIn = params.get('expires_in');

        if (!accessToken || !state || !validateState(state)) {
            return null;
        }

        const token: OAuthToken = {
            access_token: accessToken,
            expires_in: parseInt(expiresIn || '3600'),
            token_type: params.get('token_type') || 'Bearer',
            scope: params.get('scope') || OAUTH_SCOPES.join(' '),
            expires_at: Date.now() + parseInt(expiresIn || '3600') * 1000
        };

        saveToken(token);
        return token;

    } catch (error) {
        console.error('Failed to parse OAuth callback:', error);
        return null;
    }
}

/**
 * Save token to storage
 */
function saveToken(token: OAuthToken): void {
    localStorage.setItem(TOKEN_STORAGE_KEY, JSON.stringify(token));
    if (token.refresh_token) {
        localStorage.setItem(REFRESH_TOKEN_KEY, token.refresh_token);
    }
}

/**
 * Get stored token
 */
export function getStoredToken(): OAuthToken | null {
    try {
        const stored = localStorage.getItem(TOKEN_STORAGE_KEY);
        if (!stored) return null;

        const token = JSON.parse(stored) as OAuthToken;

        // Check if expired
        if (Date.now() >= token.expires_at) {
            console.log('Token expired');
            return null;
        }

        return token;

    } catch (error) {
        console.error('Failed to get stored token:', error);
        return null;
    }
}

/**
 * Check if user is authenticated
 */
export function isAuthenticated(): boolean {
    return getStoredToken() !== null;
}

/**
 * Get access token (with automatic refresh if needed)
 */
export async function getAccessToken(): Promise<string | null> {
    const token = getStoredToken();

    if (!token) {
        return null;
    }

    // If token expires in less than 5 minutes, try to refresh
    if (token.expires_at - Date.now() < 5 * 60 * 1000) {
        const refreshed = await refreshAccessToken();
        return refreshed?.access_token || null;
    }

    return token.access_token;
}

/**
 * Refresh access token
 */
async function refreshAccessToken(): Promise<OAuthToken | null> {
    const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);

    if (!refreshToken) {
        console.log('No refresh token available');
        return null;
    }

    try {
        // Note: This requires a backend endpoint to handle refresh
        // because client_secret should not be exposed in frontend
        console.warn('Token refresh requires backend implementation');
        return null;

    } catch (error) {
        console.error('Failed to refresh token:', error);
        clearTokens();
        return null;
    }
}

/**
 * Clear stored tokens (logout)
 */
export function clearTokens(): void {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    sessionStorage.removeItem('oauth_state');
}

/**
 * Initiate OAuth flow
 */
export function initiateOAuthFlow(): void {
    const authUrl = getAuthorizationUrl();
    window.location.href = authUrl;
}

/**
 * Make authenticated API request
 */
export async function makeAuthenticatedRequest(
    url: string,
    options: RequestInit = {}
): Promise<Response> {
    const accessToken = await getAccessToken();

    if (!accessToken) {
        throw new Error('Not authenticated');
    }

    const headers = new Headers(options.headers);
    headers.set('Authorization', `Bearer ${accessToken}`);

    return fetch(url, {
        ...options,
        headers
    });
}

/**
 * Get user's YouTube channel info (for verification)
 */
export async function getUserChannelInfo(): Promise<any> {
    const response = await makeAuthenticatedRequest(
        'https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true'
    );

    if (!response.ok) {
        throw new Error('Failed to get channel info');
    }

    return response.json();
}
