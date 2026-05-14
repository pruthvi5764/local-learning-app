
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { ArrowLeft, MessageCircle, Sparkles, X, Send, Maximize2 } from 'lucide-react';
import { generateAIResponse, generateVideoNotes } from '@/lib/ai-service';
import { getVideoMetadata, type YouTubeVideo } from '@/lib/youtube-ai-service';

export default function ImmersiveVideoPage() {
    const { videoId } = useParams<{ videoId: string }>();
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const startTime = searchParams.get('t') ? parseInt(searchParams.get('t')!) : 0;

    const [videoData, setVideoData] = useState<YouTubeVideo | null>(null);
    const [isAiOpen, setIsAiOpen] = useState(true);
    const [aiMessages, setAiMessages] = useState<{ role: 'user' | 'ai', text: string }[]>([
        { role: 'ai', text: "I'm analyzing the video stream. I'm here to explain concepts or summarize key points. What would you like to know?" }
    ]);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (videoId) {
            getVideoMetadata(videoId).then(setVideoData);
        }
    }, [videoId]);

    const handleSendMessage = async () => {
        if (!input.trim()) return;

        const userMsg = input;
        setInput("");
        setAiMessages(prev => [...prev, { role: 'user', text: userMsg }]);
        setLoading(true);

        try {
            const context = `Video Title: ${videoData?.title || 'Unknown'}. Video Description: ${videoData?.description || ''}`;
            const response = await generateAIResponse(userMsg, context);
            setAiMessages(prev => [...prev, { role: 'ai', text: response }]);
        } catch (error) {
            setAiMessages(prev => [...prev, { role: 'ai', text: "I'm having trouble connecting to my neural network right now." }]);
        } finally {
            setLoading(false);
        }
    };

    if (!videoId) return null;

    return (
        <div className="fixed inset-0 bg-black z-50 flex flex-col md:flex-row overflow-hidden">
            {/* 1. Main Video Area */}
            <div className={`relative flex-1 bg-black flex items-center justify-center transition-all duration-500 ${isAiOpen ? 'md:pr-[0px]' : ''}`}>

                {/* Back Button */}
                <button
                    onClick={() => navigate(-1)}
                    className="absolute z-20 h-10 w-10 rounded-full bg-black/40 backdrop-blur-md border border-white/10 flex items-center justify-center text-white hover:bg-white/10 transition-colors"
                    style={{ 
                        top: 'calc(1.5rem + var(--safe-area-inset-top))',
                        left: '1.5rem'
                    }}
                >
                    <ArrowLeft className="h-5 w-5" />
                </button>

                {/* Video Player */}
                <div className="w-full h-full relative">
                    <iframe
                        src={`https://www.youtube.com/embed/${videoId}?autoplay=1&modestbranding=1&rel=0&iv_load_policy=3${startTime > 0 ? `&start=${startTime}` : ''}`}
                        className="absolute inset-0 w-full h-full border-0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                    />
                </div>

                {/* AI Toggle (Mobile/Desktop) */}
                {!isAiOpen && (
                    <button
                        onClick={() => setIsAiOpen(true)}
                        className="absolute bottom-10 right-10 z-20 h-12 w-12 rounded-full bg-indigo-600/80 backdrop-blur-lg border border-indigo-400/30 flex items-center justify-center text-white shadow-lg shadow-indigo-500/30 animate-pulse hover:animate-none hover:scale-110 transition-all"
                    >
                        <Sparkles className="h-6 w-6" />
                    </button>
                )}
            </div>

            {/* 2. Transparent AI Analyst Overlay */}
            <div
                className={`
                    absolute md:relative bottom-0 right-0 w-full md:w-[400px] h-[50vh] md:h-full 
                    bg-black/60 backdrop-blur-xl border-l border-white/10 shadow-2xl 
                    transition-transform duration-500 ease-in-out z-40 flex flex-col
                    ${isAiOpen ? 'translate-y-0 md:translate-x-0' : 'translate-y-full md:translate-x-full md:hidden'}
                `}
            >
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-white/10 bg-white/5">
                    <div className="flex items-center gap-2">
                        <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                        <h2 className="text-sm font-bold text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-cyan-400">
                            AI Analyst Active
                        </h2>
                    </div>
                    <button
                        onClick={() => setIsAiOpen(false)}
                        className="text-slate-400 hover:text-white transition-colors"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Content Area */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin scrollbar-thumb-white/20">
                    {/* Video Info Card */}
                    {videoData && (
                        <div className="p-3 rounded-xl bg-white/5 border border-white/10 mb-4">
                            <h3 className="text-xs font-bold text-slate-200 line-clamp-1">{videoData.title}</h3>
                            <div className="flex items-center gap-2 mt-2">
                                <span className="text-[10px] bg-white/10 px-1.5 py-0.5 rounded text-slate-300">{videoData.channelTitle}</span>
                            </div>
                        </div>
                    )}

                    {/* Chat Messages */}
                    {aiMessages.map((msg, idx) => (
                        <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                            <div className={`
                                max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed
                                ${msg.role === 'user'
                                    ? 'bg-indigo-600 text-white rounded-br-none'
                                    : 'bg-white/10 text-slate-200 backdrop-blur-md border border-white/5 rounded-bl-none'}
                            `}>
                                {msg.text}
                            </div>
                        </div>
                    ))}

                    {loading && (
                        <div className="flex justify-start">
                            <div className="bg-white/5 rounded-2xl px-4 py-3 rounded-bl-none flex gap-1">
                                <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" />
                                <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce delay-100" />
                                <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce delay-200" />
                            </div>
                        </div>
                    )}
                </div>

                {/* Input Area */}
                <div className="p-4 border-t border-white/10 bg-black/20">
                    <div className="relative">
                        <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                            placeholder="Ask about the video..."
                            className="w-full bg-white/5 border border-white/10 rounded-full py-3 pl-4 pr-12 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500/50 focus:bg-white/10 transition-all"
                        />
                        <button
                            onClick={handleSendMessage}
                            disabled={!input.trim() || loading}
                            className="absolute right-1.5 top-1.5 h-9 w-9 rounded-full bg-indigo-600 flex items-center justify-center text-white disabled:opacity-50 disabled:cursor-not-allowed hover:bg-indigo-500 transition-colors"
                        >
                            <Send className="h-4 w-4" />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
