import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, XCircle, Key, ExternalLink, Trash2 } from 'lucide-react';
import {
    isOAuthConfigured,
    isAuthenticated,
    initiateOAuthFlow,
    clearTokens,
    getStoredToken
} from '@/lib/oauth-service';
import { getTranscriptCacheStats, clearTranscriptCache } from '@/lib/video-transcript-service';

export function TranscriptSettings() {
    const [authenticated, setAuthenticated] = useState(false);
    const [cacheStats, setCacheStats] = useState({ count: 0, totalSize: 0, oldestEntry: 0 });
    const [tokenInfo, setTokenInfo] = useState<any>(null);

    useEffect(() => {
        checkAuthStatus();
        updateCacheStats();
    }, []);

    const checkAuthStatus = () => {
        const isAuth = isAuthenticated();
        setAuthenticated(isAuth);

        if (isAuth) {
            const token = getStoredToken();
            setTokenInfo(token);
        }
    };

    const updateCacheStats = () => {
        const stats = getTranscriptCacheStats();
        setCacheStats(stats);
    };

    const handleConnect = () => {
        if (!isOAuthConfigured()) {
            alert('OAuth is not configured. Please add VITE_GOOGLE_OAUTH_CLIENT_ID to your .env file.');
            return;
        }
        initiateOAuthFlow();
    };

    const handleDisconnect = () => {
        if (confirm('Are you sure you want to disconnect? This will remove access to transcript features.')) {
            clearTokens();
            setAuthenticated(false);
            setTokenInfo(null);
        }
    };

    const handleClearCache = () => {
        if (confirm('Clear all cached transcripts? They will need to be re-downloaded.')) {
            clearTranscriptCache();
            updateCacheStats();
        }
    };

    const formatBytes = (bytes: number) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
    };

    const formatDate = (timestamp: number) => {
        if (timestamp === 0) return 'N/A';
        return new Date(timestamp).toLocaleDateString();
    };

    const getTokenExpiry = () => {
        if (!tokenInfo) return null;
        const expiresAt = new Date(tokenInfo.expires_at);
        const now = new Date();
        const hoursLeft = Math.floor((expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60));
        return hoursLeft;
    };

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center gap-2">
                    <Key className="w-5 h-5 text-primary" />
                    <CardTitle>Transcript Access</CardTitle>
                </div>
                <CardDescription>
                    Connect your Google account to enable real YouTube transcript fetching
                </CardDescription>
            </CardHeader>

            <CardContent className="space-y-6">
                {/* OAuth Status */}
                <div className="space-y-3">
                    <div className="flex items-center justify-between">
                        <div>
                            <h4 className="font-medium">Connection Status</h4>
                            <p className="text-sm text-muted-foreground">
                                {authenticated ? 'Connected to YouTube API' : 'Not connected'}
                            </p>
                        </div>
                        <Badge variant={authenticated ? 'default' : 'secondary'} className="gap-1">
                            {authenticated ? (
                                <>
                                    <CheckCircle2 className="w-3 h-3" />
                                    Connected
                                </>
                            ) : (
                                <>
                                    <XCircle className="w-3 h-3" />
                                    Disconnected
                                </>
                            )}
                        </Badge>
                    </div>

                    {authenticated && tokenInfo && (
                        <div className="p-3 rounded-md bg-muted/50 space-y-2 text-sm">
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Token expires in:</span>
                                <span className="font-medium">
                                    {getTokenExpiry()} hours
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Scopes:</span>
                                <span className="font-medium text-xs">YouTube Read Access</span>
                            </div>
                        </div>
                    )}
                </div>

                {/* Actions */}
                <div className="flex gap-2">
                    {authenticated ? (
                        <Button variant="destructive" onClick={handleDisconnect} className="flex-1">
                            Disconnect
                        </Button>
                    ) : (
                        <Button onClick={handleConnect} className="flex-1">
                            <Key className="w-4 h-4 mr-2" />
                            Connect Google Account
                        </Button>
                    )}
                </div>

                {/* Setup Instructions */}
                {!isOAuthConfigured() && (
                    <div className="p-4 rounded-md bg-yellow-500/10 border border-yellow-500/20">
                        <h4 className="font-medium text-yellow-600 dark:text-yellow-500 mb-2">
                            Setup Required
                        </h4>
                        <p className="text-sm text-muted-foreground mb-3">
                            To enable transcript fetching, you need to configure OAuth credentials:
                        </p>
                        <ol className="text-sm space-y-1 list-decimal list-inside text-muted-foreground">
                            <li>Create a project in Google Cloud Console</li>
                            <li>Enable YouTube Data API v3</li>
                            <li>Create OAuth 2.0 credentials</li>
                            <li>Add client ID to .env file</li>
                        </ol>
                        <a
                            href="https://console.cloud.google.com/apis/credentials"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-sm text-primary hover:underline mt-3"
                        >
                            Open Google Cloud Console
                            <ExternalLink className="w-3 h-3" />
                        </a>
                    </div>
                )}

                {/* Cache Statistics */}
                <div className="pt-4 border-t space-y-3">
                    <div className="flex items-center justify-between">
                        <h4 className="font-medium">Transcript Cache</h4>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={handleClearCache}
                            disabled={cacheStats.count === 0}
                        >
                            <Trash2 className="w-4 h-4 mr-2" />
                            Clear Cache
                        </Button>
                    </div>

                    <div className="grid grid-cols-3 gap-3 text-sm">
                        <div className="p-3 rounded-md bg-muted/50">
                            <div className="text-muted-foreground">Cached</div>
                            <div className="text-lg font-medium">{cacheStats.count}</div>
                        </div>
                        <div className="p-3 rounded-md bg-muted/50">
                            <div className="text-muted-foreground">Size</div>
                            <div className="text-lg font-medium">{formatBytes(cacheStats.totalSize)}</div>
                        </div>
                        <div className="p-3 rounded-md bg-muted/50">
                            <div className="text-muted-foreground">Oldest</div>
                            <div className="text-lg font-medium text-xs">{formatDate(cacheStats.oldestEntry)}</div>
                        </div>
                    </div>

                    <p className="text-xs text-muted-foreground">
                        Transcripts are cached for 7 days to reduce API usage and improve performance.
                    </p>
                </div>

                {/* Benefits */}
                <div className="pt-4 border-t">
                    <h4 className="font-medium mb-2">Benefits of Transcript Access</h4>
                    <ul className="text-sm space-y-1 text-muted-foreground">
                        <li className="flex items-start gap-2">
                            <CheckCircle2 className="w-4 h-4 text-green-500 mt-0.5" />
                            <span>Better video relevance scoring based on actual content</span>
                        </li>
                        <li className="flex items-start gap-2">
                            <CheckCircle2 className="w-4 h-4 text-green-500 mt-0.5" />
                            <span>Tutorial structure detection (intro, examples, conclusion)</span>
                        </li>
                        <li className="flex items-start gap-2">
                            <CheckCircle2 className="w-4 h-4 text-green-500 mt-0.5" />
                            <span>Key concept extraction for better learning paths</span>
                        </li>
                        <li className="flex items-start gap-2">
                            <CheckCircle2 className="w-4 h-4 text-green-500 mt-0.5" />
                            <span>Enhanced ranking algorithm (+20 points for relevant content)</span>
                        </li>
                    </ul>
                </div>
            </CardContent>
        </Card>
    );
}
