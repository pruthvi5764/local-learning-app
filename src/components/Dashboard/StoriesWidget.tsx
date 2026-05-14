import { useEffect, useState, memo } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { useCommunityStore } from '@/store/useCommunityStore';
import { ImmersiveReelViewer } from '@/components/community/ImmersiveReelViewer';
import { CreateCourseDialog } from '@/components/CreateCourseDialog';
import { Plus, Flame, PlayCircle, Target, Clock, Sparkles, Zap, BrainCircuit, BarChart3 } from 'lucide-react';
import { motion } from 'framer-motion';

export const StoriesWidget = memo(function StoriesWidget() {
    const { userProgress, categories, activeCategory, activeTopic } = useAppStore();
    const { reels, fetchReels, seenVideoIds } = useCommunityStore();
    const [viewerOpen, setViewerOpen] = useState(false);
    const [startReelIndex, setStartReelIndex] = useState(0);

    // Filter out seen reels for the dashboard view
    const contextualReels = reels.filter(r => !seenVideoIds.includes(r.id)).slice(0, 5);

    useEffect(() => {
        // Only fetch if we have no unseen reels
        if (contextualReels.length > 0) return;

        let searchContext = "coding motivation";
        if (activeCategory && activeTopic) {
            const category = categories.find(c => c.id === activeCategory);
            const topic = category?.topics?.find(t => t.id === activeTopic);
            if (topic) searchContext = `${topic.title} programming shorts`;
        } else if (categories.length > 0) {
            const sortedCategories = [...categories]
                .filter(c => c.id !== 'quick-notes-category')
                .sort((a: any, b: any) => (b.lastAccessedAt || 0) - (a.lastAccessedAt || 0));
            if (sortedCategories.length > 0) searchContext = `${sortedCategories[0].title} tutorial shorts`;
        }
        const funnyTopic = ["programming humor", "CS memes", "developer life funny"][Math.floor(Math.random() * 3)];
        fetchReels(`${searchContext} ${funnyTopic}`, false);
    }, [activeCategory, activeTopic, categories, contextualReels.length]);

    const handleOpenReel = (reelId: string) => {
        const index = reels.findIndex(r => r.id === reelId);
        if (index !== -1) {
            setStartReelIndex(index);
            setViewerOpen(true);
        }
    };

    return (
        <div className="w-full relative py-2">
            <div className="flex items-center gap-4 overflow-x-auto no-scrollbar pb-2 px-0">
                
                {/* 1. LEVEL STORY */}
                <motion.div 
                    whileHover={{ scale: 1.05 }}
                    className="flex flex-col items-center gap-2 cursor-pointer group shrink-0"
                >
                    <div className="w-20 h-20 rounded-full bg-blue-600/10 border border-blue-500/20 flex flex-col items-center justify-center gap-1 transition-all group-hover:border-blue-500/50 shadow-lg shadow-blue-500/5 overflow-hidden relative">
                         <div className="absolute inset-0 bg-gradient-to-t from-blue-600/10 to-transparent" />
                         <Target className="h-5 w-5 text-blue-400 relative z-10" />
                         <div className="text-[9px] font-black text-white relative z-10">L0{userProgress.level}</div>
                    </div>
                    <span className="text-[9px] font-black uppercase tracking-widest text-slate-500 group-hover:text-white transition-colors">Level</span>
                </motion.div>

                {/* 3. TIME STORY */}
                <motion.div 
                    whileHover={{ scale: 1.05 }}
                    className="flex flex-col items-center gap-2 cursor-pointer group shrink-0"
                >
                    <div className="w-20 h-20 rounded-full bg-emerald-600/10 border border-emerald-500/20 flex flex-col items-center justify-center gap-1 transition-all group-hover:border-emerald-500/50 shadow-lg shadow-emerald-500/5 overflow-hidden relative">
                         <div className="absolute inset-0 bg-gradient-to-t from-emerald-600/10 to-transparent" />
                         <Clock className="h-5 w-5 text-emerald-400 relative z-10" />
                         <div className="text-[9px] font-black text-white relative z-10">{userProgress.minutesLearnedToday}M</div>
                    </div>
                    <span className="text-[9px] font-black uppercase tracking-widest text-slate-500 group-hover:text-white transition-colors">Session</span>
                </motion.div>

                {/* --- SEPARATOR --- */}
                <div className="w-1.5 h-1.5 rounded-full bg-white/5 mx-1" />

                {/* 4. VIDEO STORIES */}
                {contextualReels.length > 0 ? contextualReels.map((reel, index) => (
                    <motion.div
                        key={reel.id}
                        whileHover={{ scale: 1.05 }}
                        className="flex flex-col items-center gap-2 cursor-pointer group shrink-0"
                        onClick={() => handleOpenReel(reel.id)}
                    >
                        <div className="relative">
                            <div className="w-20 h-20 rounded-full p-[2px] bg-gradient-to-tr from-indigo-500/20 via-purple-500/20 to-pink-500/20 group-hover:from-indigo-500 group-hover:via-purple-500 group-hover:to-pink-500 transition-all duration-500 shadow-2xl shadow-purple-500/10 overflow-hidden">
                                <div className="w-full h-full rounded-full bg-black overflow-hidden relative border border-white/10">
                                    {reel.thumbnailUrl ? (
                                        <img
                                            src={reel.thumbnailUrl}
                                            alt={reel.title}
                                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 opacity-60 group-hover:opacity-100"
                                            onError={(e) => {
                                                (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1626814026160-2237a95fc5a0?w=800&q=80';
                                            }}
                                        />
                                    ) : (
                                        <div className="w-full h-full bg-slate-900 flex items-center justify-center">
                                            <PlayCircle className="h-5 w-5 text-slate-700 group-hover:text-purple-400 transition-colors" />
                                        </div>
                                    )}
                                    <div className="absolute inset-0 bg-black/40 group-hover:bg-transparent transition-colors" />
                                </div>
                            </div>
                        </div>
                        <span className="text-[8px] font-black text-slate-500 max-w-[70px] truncate text-center uppercase tracking-tighter group-hover:text-white transition-colors">
                            {reel.title}
                        </span>
                    </motion.div>
                )) : (
                    // Placeholder circles if loading
                    [1, 2, 3, 4].map((i) => (
                        <div key={i} className="flex flex-col items-center gap-2 animate-pulse shrink-0">
                            <div className="w-20 h-20 rounded-full bg-white/5 border border-white/10" />
                            <div className="w-12 h-2 bg-white/5 rounded" />
                        </div>
                    ))
                )}

                {/* 5. ADD NEW */}
                <CreateCourseDialog>
                    <motion.div 
                        whileHover={{ scale: 1.05 }}
                        className="flex flex-col items-center gap-2 cursor-pointer group shrink-0"
                    >
                        <div className="w-20 h-20 rounded-full border-2 border-dashed border-white/5 bg-white/5 hover:bg-white/10 hover:border-indigo-500/40 transition-all flex items-center justify-center relative">
                            <Plus className="h-5 w-5 text-slate-600 group-hover:text-indigo-400 transition-colors" />
                        </div>
                        <span className="text-[9px] font-black uppercase tracking-widest text-slate-500 group-hover:text-white transition-colors">New</span>
                    </motion.div>
                </CreateCourseDialog>
            </div>

            {/* Immersive Viewer Overlay */}
            {viewerOpen && (
                <ImmersiveReelViewer
                    reels={reels}
                    initialIndex={startReelIndex}
                    onClose={() => setViewerOpen(false)}
                />
            )}
        </div>
    );
});
