import { useState, useEffect, memo } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { useCommunityStore } from '@/store/useCommunityStore';
import { recommendSimpleVideos, type VideoRecommendation } from '@/lib/video-service';
import { Sparkles, Play, Zap, Compass, MessageSquare, ArrowUpRight, Clock, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

export const RecommendedVideos = memo(function RecommendedVideos() {
    const { activeTopic, activeCategory, categories, dashboardVideos, setDashboardVideos, markVideoAsWatched } = useAppStore();
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    // Helper to get current topic title
    const getCurrentTopicTitle = () => {
        let title = "Future Technology";
        if (activeTopic) {
            categories.forEach(cat => {
                const found = cat.topics.find(t => t.id === activeTopic);
                if (found) title = found.title;
            });
        } else if (categories.length > 0) {
            const allTopics = categories.flatMap(c => c.topics || []).filter(t => t);
            if (allTopics.length > 0) title = allTopics[0].title;
        }
        return title;
    };

    const currentTopicTitle = getCurrentTopicTitle();
    const videos = dashboardVideos[currentTopicTitle] || [];

    useEffect(() => {
        async function fetchRecommendations() {
            // Only fetch if we don't have enough videos for this topic
            if (videos.length >= 3) return;

            setLoading(true);
            try {
                const filteredRecommendations = await recommendSimpleVideos(currentTopicTitle, 'intermediate', 12);
                // Store in global state
                setDashboardVideos(currentTopicTitle, filteredRecommendations);
            } catch (error) {
                console.error("Failed to load recommendations", error);
            } finally {
                setLoading(false);
            }
        }
        fetchRecommendations();
    }, [currentTopicTitle, videos.length]);

    const handleVideoClick = (video: any) => {
        // Mark as watched (removes it from current view list)
        markVideoAsWatched(currentTopicTitle, video.id);
        navigate(`/watch/${encodeURIComponent(video.id)}`);
    };

    if (loading) {
        return (
            <div className="grid grid-cols-3 gap-6">
                {[1, 2, 3].map(i => (
                    <div key={i} className="aspect-video bg-white/5 rounded-[2rem] animate-pulse border border-white/5 relative overflow-hidden">
                         <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full animate-[shimmer_2s_infinite]" />
                    </div>
                ))}
            </div>
        );
    }

    if (videos.length === 0 && !loading) {
        return (
            <div className="p-12 rounded-[2.5rem] border border-dashed border-white/10 bg-indigo-500/5 flex flex-col items-center justify-center text-center space-y-4">
                <Compass className="w-10 h-10 text-slate-700" />
                <div className="space-y-1">
                    <h4 className="text-sm font-black text-slate-500 uppercase tracking-widest">Discovery Calibration Required</h4>
                    <p className="text-[10px] text-slate-600 font-bold uppercase tracking-widest">Process more nodes to initialize stream</p>
                </div>
            </div>
        );
    }

    return (
        <div className="grid grid-cols-3 gap-8">
            {videos.slice(0, 6).map((video, idx) => (
                <motion.div
                    key={video.id + idx}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    onClick={() => handleVideoClick(video)}
                    className="group relative bg-[#0a0f25]/40 backdrop-blur-3xl border border-white/5 rounded-[2.5rem] overflow-hidden cursor-pointer hover:border-indigo-500/30 transition-all shadow-2xl hover:shadow-indigo-500/10 flex flex-col h-full"
                >
                    {/* Thumbnail */}
                    <div className="relative aspect-video w-full overflow-hidden bg-slate-900">
                        <img
                            src={video.thumbnail}
                            alt={video.title}
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000 opacity-80 group-hover:opacity-100"
                            onError={(e) => {
                                (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=800&q=80';
                            }}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                        
                        {/* Hover Play Button */}
                        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                            <div className="h-14 w-14 rounded-full bg-white text-black flex items-center justify-center shadow-2xl scale-75 group-hover:scale-100 transition-transform duration-500">
                                <Play className="h-6 w-6 fill-current ml-1" />
                            </div>
                        </div>
                    </div>

                    {/* Content */}
                    <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                        <div className="space-y-2">
                           
                            <h4 className="text-base font-black text-white line-clamp-2 leading-tight font-outfit tracking-tight group-hover:text-indigo-300 transition-colors">
                                {video.title}
                            </h4>
                        </div>

                        <div className="flex items-center justify-between pt-4 border-t border-white/5">
                            <div className="flex items-center gap-2">
                                <div className="w-5 h-5 rounded-md bg-white/5 border border-white/10 flex items-center justify-center text-[8px] font-black text-slate-500 uppercase">
                                    {video.channel.charAt(0)}
                                </div>
                                <span className="text-[10px] font-bold text-slate-400 truncate max-w-[120px]">{video.channel}</span>
                            </div>
                            <ArrowUpRight className="w-4 h-4 text-slate-600 group-hover:text-white transition-colors" />
                        </div>
                    </div>
                </motion.div>
            ))}
        </div>
    );
});
