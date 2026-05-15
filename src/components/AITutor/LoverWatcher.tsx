
import { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLoverStore } from '@/store/useLoverStore';
import { analyzeUserSituation } from '@/lib/ai-service';
import { type VisionAnalysisResult } from '@/types';
import { toast } from 'sonner';

interface LoverWatcherProps {
    enabled: boolean;
    onToggle: () => void;
}

export function LoverWatcher({ enabled, onToggle }: LoverWatcherProps) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [lastResult, setLastResult] = useState<VisionAnalysisResult | null>(null);
    const { lover } = useLoverStore();

    // Camera Stream Management
    useEffect(() => {
        let stream: MediaStream | null = null;

        const startCamera = async () => {
            if (!enabled) return;
            try {
                stream = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240 } });
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                }
            } catch (err) {
                console.error("Camera Error:", err);
                toast.error("Could not access camera for Lover Watcher");
                onToggle(); // Turn off if failed
            }
        };

        const stopCamera = () => {
            if (stream) {
                stream.getTracks().forEach(track => track.stop());
                stream = null;
            }
        };

        if (enabled) {
            startCamera();
        } else {
            stopCamera();
        }

        return () => stopCamera();
    }, [enabled, onToggle]);

    const [hasVisionError, setHasVisionError] = useState(false);

    // Analysis Loop (Every 60s)
    useEffect(() => {
        if (!enabled || hasVisionError) return;

        const analyze = async () => {
            if (!videoRef.current || !canvasRef.current || isAnalyzing || hasVisionError) return;

            try {
                setIsAnalyzing(true);
                const video = videoRef.current;
                const canvas = canvasRef.current;

                // Draw frame
                canvas.width = video.videoWidth;
                canvas.height = video.videoHeight;
                canvas.getContext('2d')?.drawImage(video, 0, 0);

                const base64 = canvas.toDataURL('image/jpeg', 0.7); // Low quality for speed

                const result = await analyzeUserSituation(base64);
                console.log("Watcher Result:", result);

                if (result.confidence > 60) {
                    handleReaction(result);
                    setLastResult(result);
                }

            } catch (err: any) {
                // If specific API key error, stop trying
                if (err.message && err.message.includes("Vision Analysis requires")) {
                    console.warn("Vision Analysis Stopped (Missing Key):", err.message);
                    setHasVisionError(true);
                    toast.error("Lover Watcher Paused: Missing Vision-capable API Key.");
                } else {
                    console.error("Analysis Loop Error:", err);
                }
            } finally {
                setIsAnalyzing(false);
            }
        };

        // Initial check after 5s, then every 60s
        const initialTimer = setTimeout(analyze, 5000);
        const interval = setInterval(analyze, 60000);

        return () => {
            clearTimeout(initialTimer);
            clearInterval(interval);
        };
    }, [enabled, lover]);

    // Reaction Logic
    const handleReaction = (result: VisionAnalysisResult) => {
        if (!lover) return;

        // Speak Logic
        const speak = (text: string) => {
            const utterance = new SpeechSynthesisUtterance(text);
            const voices = window.speechSynthesis.getVoices();
            const femaleVoice = voices.find(v => v.name.includes('Female') || v.name.includes('Google US English'));
            if (femaleVoice) utterance.voice = femaleVoice;
            window.speechSynthesis.speak(utterance);
            toast(`${lover.name} says: "${text}"`, { icon: '❤️' });
        };

        // State Change Check (Only react if state CHANGED to avoid spam)
        // OR if state is critical (like Sleeping)

        // 1. SLEEPING
        if (result.activity === 'sleeping') {
            speak("You look so peaceful... sweet dreams.");
            return;
        }

        // 2. TIRED / DEFOCUS
        if (result.emotion === 'tired' || result.emotion === 'stressed') {
            // Only if we haven't just said it
            if (lastResult?.emotion !== 'tired') {
                speak("You look tired. Maybe take a break?");
            }
            return;
        }

        // 3. READING / WORKING (Positive Reinforcement)
        if (result.activity === 'reading' || result.activity === 'working') {
            // Random chance (20%) to encourage
            if (Math.random() > 0.8) {
                speak("I love seeing you focused. Keep going!");
            }
        }
    };

    return (
        <div className="hidden">
            <video ref={videoRef} autoPlay playsInline muted />
            <canvas ref={canvasRef} />
        </div>
    );
}
