/**
 * CLIPBOARD MONITOR — Phase 2
 * Transient background service to automatically detect API keys (Groq, OpenAI)
 * from the user's clipboard, enabling a zero-paste workflow.
 */

export interface ClipboardMatch {
    provider: 'groq' | 'openai';
    key: string;
}

export type ClipboardCallback = (match: ClipboardMatch) => void;

class ClipboardMonitorService {
    private isMonitoring = false;
    private intervalId: number | null = null;
    private lastSeenText = '';
    private callbacks: Set<ClipboardCallback> = new Set();
    private activeUntil = 0;

    // Regex patterns for API keys
    private patterns = {
        groq: /^gsk_[A-Za-z0-9]{40,60}$/,
        openai: /^sk-(?:proj-|)[A-Za-z0-9_-]{40,100}$/,
    };

    /**
     * Starts monitoring the clipboard for API keys.
     * Monitoring is transient and stops automatically after the timeout.
     * @param timeoutMs Duration to keep monitoring (default 2 minutes)
     */
    start(timeoutMs: number = 120000) {
        if (this.isMonitoring) {
            // Extend the timeout if already running
            this.activeUntil = Date.now() + timeoutMs;
            return;
        }

        this.isMonitoring = true;
        this.activeUntil = Date.now() + timeoutMs;
        this.lastSeenText = '';

        // Check clipboard every 1 second
        this.intervalId = window.setInterval(async () => {
            if (Date.now() > this.activeUntil) {
                this.stop();
                return;
            }

            try {
                // Requires user to have granted clipboard-read permission
                // which is typically prompted when this is first called after a user gesture.
                const text = await navigator.clipboard.readText();
                
                if (text && text !== this.lastSeenText) {
                    this.lastSeenText = text;
                    this.checkText(text.trim());
                }
            } catch (err) {
                // Clipboard read failed (e.g., permission denied or not focused)
                // We silently ignore since this is a progressive enhancement.
            }
        }, 1000);
    }

    /**
     * Stops monitoring the clipboard.
     */
    stop() {
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
        }
        this.isMonitoring = false;
    }

    /**
     * Subscribes to clipboard match events.
     */
    subscribe(callback: ClipboardCallback) {
        this.callbacks.add(callback);
        return () => this.callbacks.delete(callback);
    }

    private checkText(text: string) {
        if (this.patterns.groq.test(text)) {
            this.notify({ provider: 'groq', key: text });
            // Optionally stop monitoring for this provider if found
        } else if (this.patterns.openai.test(text)) {
            this.notify({ provider: 'openai', key: text });
        }
    }

    private notify(match: ClipboardMatch) {
        this.callbacks.forEach(cb => cb(match));
    }
}

export const clipboardMonitor = new ClipboardMonitorService();
