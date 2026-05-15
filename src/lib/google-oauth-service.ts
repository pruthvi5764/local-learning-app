/**
 * GOOGLE OAUTH SERVICE — Phase 1
 * Authenticates the user with Google and extracts a YouTube Data API OAuth token.
 * This replaces manual API key entry — users just sign in with Google.
 */

import {
    GoogleAuthProvider,
    signInWithPopup,
    getAuth,
    OAuthCredential,
} from 'firebase/auth';
import { auth } from './firebase';

export interface GoogleOAuthResult {
    success: boolean;
    accessToken?: string;
    email?: string;
    displayName?: string;
    photoURL?: string;
    expiresAt?: number; // Unix ms timestamp
    error?: string;
}

const YOUTUBE_SCOPES = [
    'https://www.googleapis.com/auth/youtube.readonly',
];

/**
 * Opens a Google Sign-In popup and requests YouTube Data API access.
 * Returns the OAuth access token if successful.
 *
 * The access token can be used as a Bearer token in YouTube Data API calls,
 * replacing the need for a manual API key entirely.
 */
export async function connectGoogleYouTube(): Promise<GoogleOAuthResult> {
    const provider = new GoogleAuthProvider();

    // Request YouTube readonly scope
    YOUTUBE_SCOPES.forEach(scope => provider.addScope(scope));

    // Force account picker even if already signed in
    provider.setCustomParameters({ prompt: 'select_account' });

    try {
        const result = await signInWithPopup(auth, provider);
        const credential = GoogleAuthProvider.credentialFromResult(result) as OAuthCredential & { accessToken?: string };

        if (!credential?.accessToken) {
            return {
                success: false,
                error: 'Google sign-in succeeded but no access token was returned. Try again.',
            };
        }

        // Google OAuth tokens typically expire in 1 hour
        const expiresAt = Date.now() + 55 * 60 * 1000; // 55 min buffer

        return {
            success: true,
            accessToken: credential.accessToken,
            email: result.user.email || undefined,
            displayName: result.user.displayName || undefined,
            photoURL: result.user.photoURL || undefined,
            expiresAt,
        };
    } catch (err: any) {
        // User closed the popup
        if (err.code === 'auth/popup-closed-by-user') {
            return { success: false, error: 'Sign-in cancelled.' };
        }
        // Popup blocked
        if (err.code === 'auth/popup-blocked') {
            return {
                success: false,
                error: 'Popup was blocked. Please allow popups for this site and try again.',
            };
        }
        return { success: false, error: err.message || 'Unknown error during Google sign-in.' };
    }
}

/**
 * Checks if a stored OAuth token is still valid (not expired).
 */
export function isTokenValid(expiresAt?: number): boolean {
    if (!expiresAt) return false;
    return Date.now() < expiresAt;
}

/**
 * Attempts a silent token refresh by re-authenticating with Google.
 * Only works if the user has already granted permission in this session.
 * On failure, the user must re-click "Connect Google".
 */
export async function refreshGoogleToken(): Promise<GoogleOAuthResult> {
    const currentUser = auth.currentUser;
    if (!currentUser) {
        return { success: false, error: 'No user is signed in.' };
    }

    try {
        // Force a fresh ID token from Firebase — this re-validates the session
        await currentUser.getIdToken(true);

        // Re-trigger the sign-in silently (no popup — uses existing consent)
        const provider = new GoogleAuthProvider();
        YOUTUBE_SCOPES.forEach(scope => provider.addScope(scope));

        // Use reauthenticateWithPopup for token refresh (requires user gesture if session expired)
        const result = await signInWithPopup(auth, provider);
        const credential = GoogleAuthProvider.credentialFromResult(result) as OAuthCredential & { accessToken?: string };

        if (!credential?.accessToken) {
            return { success: false, error: 'Token refresh failed — no access token returned.' };
        }

        return {
            success: true,
            accessToken: credential.accessToken,
            email: result.user.email || undefined,
            expiresAt: Date.now() + 55 * 60 * 1000,
        };
    } catch (err: any) {
        return { success: false, error: err.message || 'Token refresh failed.' };
    }
}
