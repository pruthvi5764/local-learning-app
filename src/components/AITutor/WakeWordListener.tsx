
import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

// Helper for Fuzzy Matching (Levenshtein Distance)
function getLevenshteinDistance(a: string, b: string): number {
    const matrix = [];
    for (let i = 0; i <= b.length; i++) matrix[i] = [i];
    for (let j = 0; j <= a.length; j++) matrix[0][j] = j;

    for (let i = 1; i <= b.length; i++) {
        for (let j = 1; j <= a.length; j++) {
            if (b.charAt(i - 1) === a.charAt(j - 1)) {
                matrix[i][j] = matrix[i - 1][j - 1];
            } else {
                matrix[i][j] = Math.min(
                    matrix[i - 1][j - 1] + 1, // substitution
                    Math.min(
                        matrix[i][j - 1] + 1, // insertion
                        matrix[i - 1][j] + 1  // deletion
                    )
                );
            }
        }
    }
    return matrix[b.length][a.length];
}

interface WakeWordListenerProps {
    enabled: boolean;
    triggers: string[];
    onWake: () => void;
    onToggle: (enabled: boolean) => void;
}

export function WakeWordListener({ enabled, triggers, onWake, onToggle }: WakeWordListenerProps) {
    const [isListening, setIsListening] = useState(false);
    const recognitionRef = useRef<any>(null);

    // Advanced: Fuzzy Match Logic
    const checkWakeWord = (transcript: string) => {
        // 1. Exact match check (fastest)
        if (triggers.some(t => transcript.includes(t.toLowerCase()))) return true;

        // 2. Fuzzy match checks
        const words = transcript.split(' ');

        // Check fuzzy match against last 3 words (sliding window) to handle "Hello [Name]"
        const recentPhrase = words.slice(-3).join(' ');
        const lastWord = words[words.length - 1];

        // Check each trigger against recent segments
        for (const trigger of triggers) {
            const t = trigger.toLowerCase();

            // Check full phrase distance
            const phraseDist = getLevenshteinDistance(recentPhrase, t);
            if (phraseDist <= 2) {
                console.log("[WakeWord] Fuzzy Match (Phrase)", recentPhrase);
                return true;
            }

            // Check single word distance (if trigger is single word)
            if (!t.includes(' ')) {
                const wordDist = getLevenshteinDistance(lastWord, t);
                if (wordDist <= 2 && t.length > 3) { // Only loose match if word is long enough
                    console.log("[WakeWord] Fuzzy Match (Word)", lastWord);
                    return true;
                }
            }
        }
        return false;
    };

    useEffect(() => {
        if (typeof window !== 'undefined' && 'webkitSpeechRecognition' in window) {
            const SpeechRecognition = (window as any).webkitSpeechRecognition;
            recognitionRef.current = new SpeechRecognition();
            recognitionRef.current.continuous = true;
            recognitionRef.current.interimResults = true;
            recognitionRef.current.lang = 'en-US';

            recognitionRef.current.onresult = (event: any) => {
                const results = event.results;
                const lastResult = results[results.length - 1];
                const transcript = lastResult[0].transcript.toLowerCase().trim();

                // console.log("[WakeWord] Heard:", transcript); // Debugging

                if (checkWakeWord(transcript)) {
                    console.log("[WakeWord] TRIGGERED!");
                    onWake();
                    // Optional: Reset recognition to clear buffer
                    try {
                        recognitionRef.current.abort();
                        setTimeout(() => recognitionRef.current.start(), 100);
                    } catch (e) { }
                }
            };

            recognitionRef.current.onend = () => {
                setIsListening(false);
                if (enabled) {
                    setTimeout(() => {
                        try {
                            recognitionRef.current.start();
                            setIsListening(true);
                        } catch (e) {
                            console.log("Failed to restart listener", e);
                        }
                    }, 100); // 100ms delay to prevent thrashing
                }
            };

            recognitionRef.current.onerror = (event: any) => {
                if (event.error === 'not-allowed') {
                    onToggle(false);
                    toast.error("Microphone permission denied.");
                }
            };
        }

        return () => {
            if (recognitionRef.current) {
                recognitionRef.current.stop();
            }
        };
    }, [JSON.stringify(triggers), onWake, enabled, onToggle]); // Use JSON.stringify for deep comparison of array

    // Effect to start/stop based on 'enabled' prop (Simplified)
    useEffect(() => {
        if (!recognitionRef.current) return;

        if (enabled && !isListening) {
            try {
                recognitionRef.current.start();
                setIsListening(true);
            } catch (e) { /* ignore */ }
        } else if (!enabled && isListening) {
            recognitionRef.current.stop();
            setIsListening(false);
        }
    }, [enabled, isListening]);

    const handleToggle = () => {
        const newState = !enabled;
        onToggle(newState);
        if (newState) {
            toast.success(`Listening (Advanced) for: ${triggers[0]}...`);
        } else {
            toast.info("Voice Wake Disabled");
        }
    };

    return null;
}
