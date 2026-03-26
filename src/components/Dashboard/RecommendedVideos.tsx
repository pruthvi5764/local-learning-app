import { useState, useEffect, memo } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { useCommunityStore } from '@/store/useCommunityStore';
import { recommendSimpleVideos, type VideoRecommendation } from '@/lib/video-service';
import { Sparkles, Play, Zap, Compass, MessageSquare } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const RecommendedVideos = memo(function RecommendedVideos() {
    const { activeTopic, activeCategory, userProgress, categories, vortexChatHistory, mindMaps, quizResults } = useAppStore();
    const { groups, seenVideoIds } = useCommunityStore();
    const [videos, setVideos] = useState<VideoRecommendation[]>([]);
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        async function fetchRecommendations() {
            setLoading(true);
            try {
                // 1. Determine current primary topic/context
                let currentTopic = { id: "", title: "Future Technology" }; // Default fallback

                if (activeTopic) {
                    // Find topic name from ID
                    categories.forEach(cat => {
                        const found = cat.topics.find(t => t.id === activeTopic);
                        if (found) currentTopic = { id: found.id, title: found.title };
                    });
                } else if (categories.length > 0) {
                    // If no active topic, try to find a recent one or default to the first available
                    const allTopics = categories.flatMap(c => c.topics || []).filter(t => t);
                    if (allTopics.length > 0) {
                        currentTopic = { id: allTopics[0].id, title: allTopics[0].title };
                    }
                }

                // 2. Fetch Efficient "Lite" Recommendations
                // Bypasses AI query generation to save credits and focuses on < 15 min videos
                console.log("⚡ Fetching Efficient Lite Recommendations...");
                const filteredRecommendations = await recommendSimpleVideos(
                    currentTopic.title,
                    'intermediate', // Baseline for dashboard
                    5               // Show 5 videos
                );

                setVideos(filteredRecommendations);
            } catch (error) {
                console.error("Failed to load recommendations", error);
            } finally {
                setLoading(false);
            }
        }

        fetchRecommendations();
    }, [activeTopic, activeCategory]); // Only re-fetch if topic/category changes

    if (loading) {
        return (
            <div className="py-4">
                <div className="flex items-center gap-2 mb-4 px-1">
                    <h3 className="text-lg font-black text-white tracking-tight">Scouting Content...</h3>
                </div>
                <div className="flex gap-4 overflow-x-auto pb-4 px-1 scrollbar-hide">
                    {[1, 2, 3].map(i => (
                        <div key={i} className="min-w-[280px] h-[230px] bg-[#0d0d0d] rounded-[2rem] animate-pulse border border-white/5" />
                    ))}
                </div>
            </div>
        );
    }

    if (videos.length === 0 && !loading) {
        return (
            <section className="py-2 opacity-60">
                <div className="flex items-center justify-between mb-4 px-1">
                    <h3 className="text-lg font-black text-slate-500 italic">New Discoveries Soon</h3>
                </div>
                <div className="p-8 rounded-[2rem] border border-dashed border-white/10 bg-black/20 flex flex-col items-center justify-center text-center">
                    <p className="text-[10px] text-slate-600 font-bold max-w-[200px] uppercase tracking-widest">
                        Keep learning to unlock recommendations
                    </p>
                </div>
            </section>
        );
    }

    return (
        <section className="py-6 -mx-6">
            <div className="flex items-center justify-between mb-6 px-6">
                <h3 className="text-2xl font-black text-white tracking-tighter">Learning Picks</h3>
            </div>

            <div className="flex gap-5 overflow-x-auto pb-8 px-6 no-scrollbar snap-x snap-mandatory scroll-smooth">
                {videos.map((video, idx) => (
                    <div
                        key={idx}
                        onClick={() => navigate(`/watch/${encodeURIComponent(video.id)}`)}
                        className="group snap-center min-w-[300px] w-[82vw] bg-[#0d0d0d] border border-white/5 rounded-[2.5rem] overflow-hidden cursor-pointer active:scale-[0.98] transition-all shadow-black/40 shadow-2xl flex-shrink-0"
                    >
                        {/* Thumbnail Container */}
                        <div className="relative aspect-video w-full overflow-hidden bg-slate-50">
                            <img
                                src={video.thumbnail}
                                alt={video.title}
                                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000"
                                onError={(e) => {
                                    const target = e.target as HTMLImageElement;
                                    target.onerror = null;
                                    target.src = 'https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=800&q=80';
                                }}
                            />
                            
                            {/* Glass Play Overlay */}
                            <div className="absolute inset-0 flex items-center justify-center">
                                <div className="h-16 w-16 rounded-full bg-white/90 backdrop-blur-md flex items-center justify-center shadow-2xl scale-90 opacity-0 group-hover:scale-100 group-hover:opacity-100 transition-all duration-500 border border-white">
                                    <Play className="h-7 w-7 text-indigo-600 fill-indigo-600 ml-1" />
                                </div>
                            </div>

                            {/* Duration Badge */}
                            <div className="absolute top-4 left-4 px-3 py-1 rounded-xl bg-white/40 backdrop-blur-md text-[10px] font-black text-slate-900 border border-white/20">
                                {video.duration || 'PREMIUM'}
                            </div>
                        </div>

                        {/* Content */}
                        <div className="p-8">
                            <h4 className="text-lg font-black text-white line-clamp-2 leading-tight mb-5 group-hover:text-blue-400 transition-colors tracking-tight">
                                {video.title}
                            </h4>

                            <div className="flex items-center justify-between">
                                <span className="flex items-center gap-3 text-xs text-slate-500 font-bold">
                                    <div className="w-2 h-2 rounded-full bg-blue-500/50" />
                                    {video.channel}
                                </span>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </section>
    );
});
