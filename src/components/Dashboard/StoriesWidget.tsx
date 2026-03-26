import { useEffect, useState, memo } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { useCommunityStore } from '@/store/useCommunityStore';
import { ImmersiveReelViewer } from '@/components/community/ImmersiveReelViewer';
import { CreateCourseDialog } from '@/components/CreateCourseDialog';
import { Plus, Flame, PlayCircle, Target, Clock } from 'lucide-react';

export const StoriesWidget = memo(function StoriesWidget() {
    const { userProgress, categories, activeCategory, activeTopic } = useAppStore();
    const { reels, fetchReels } = useCommunityStore();
    const [viewerOpen, setViewerOpen] = useState(false);
    const [startReelIndex, setStartReelIndex] = useState(0);
    const [contextualReels, setContextualReels] = useState<any[]>([]);

    // Smart Context Logic
    useEffect(() => {
        // Determine what the user is learning
        let searchContext = "coding motivation"; // default

        if (activeCategory && activeTopic) {
            const category = categories.find(c => c.id === activeCategory);
            const topic = category?.topics?.find(t => t.id === activeTopic);
            if (topic) {
                searchContext = `${topic.title} programming shorts`;
            }
        } else if (categories.length > 0) {
            // Smart Fallback: Find the most recently accessed category
            const sortedCategories = [...categories]
                .filter(c => c.id !== 'quick-notes-category')
                .sort((a: any, b: any) => (b.lastAccessedAt || 0) - (a.lastAccessedAt || 0));

            if (sortedCategories.length > 0) {
                searchContext = `${sortedCategories[0].title} tutorial shorts`;
            }
        }

        // Fetch reels specifically for this context
        // MIXED STRATEGY: Main Topic + "Funny/Memes" to prevent boredom
        const funnyTopic = ["programming humor", "computer science memes", "tech fails funny", "coding comedy", "developer life funny"][Math.floor(Math.random() * 5)];

        fetchReels(`${searchContext} ${funnyTopic}`, undefined);

    }, [activeCategory, activeTopic, categories]);

    // Update local state when store reels change
    useEffect(() => {
        if (reels.length > 0) {
            setContextualReels(reels.slice(0, 5)); // Take top 5 for stories
        }
    }, [reels]);

    const handleOpenReel = (index: number) => {
        setStartReelIndex(index);
        setViewerOpen(true);
    };

    return (
        <div className="w-full overflow-x-auto no-scrollbar py-6">
            <div className="flex items-center gap-6 px-4">

                {/* 1. Your Story (Streak) - Premium Gold/Orange */}
                <div className="flex flex-col items-center gap-3 cursor-pointer group shrink-0">
                    <div className="relative">
                        <div className="w-[60px] h-[60px] rounded-full p-[2px] bg-gradient-to-tr from-amber-400 via-orange-500 to-rose-600 transition-all duration-500 shadow-xl shadow-orange-500/20 group-hover:scale-110 active:scale-95">
                            <div className="w-full h-full rounded-full bg-black flex items-center justify-center border border-white/5 shadow-inner overflow-hidden">
                                <Flame className="h-6 w-6 text-orange-500 fill-orange-500" />
                            </div>
                        </div>
                        <div className="absolute -bottom-1 -right-1 bg-black rounded-lg p-0.5 shadow-lg border border-white/10">
                            <div className="bg-orange-600 text-[9px] font-black text-white px-1.5 py-0.5 rounded-md font-mono">
                                {userProgress.streak}
                            </div>
                        </div>
                    </div>
                    <span className="text-[10px] text-slate-500 font-black uppercase tracking-widest group-hover:text-orange-500 transition-colors">Goal</span>
                </div>

                {/* 2. Minutes Goal - Premium Emerald */}
                <div className="flex flex-col items-center gap-3 cursor-pointer group shrink-0">
                    <div className="relative">
                        <div className="w-[60px] h-[60px] rounded-full p-[2px] bg-gradient-to-tr from-emerald-400 via-teal-500 to-cyan-600 transition-all duration-500 shadow-xl shadow-emerald-500/20 group-hover:scale-110 active:scale-95">
                            <div className="w-full h-full rounded-full bg-black flex items-center justify-center border border-white/5 shadow-inner">
                                <Clock className="h-6 w-6 text-emerald-400" />
                            </div>
                        </div>
                    </div>
                    <span className="text-[10px] text-slate-500 font-black uppercase tracking-widest group-hover:text-emerald-400 transition-colors">Time</span>
                </div>

                {/* 3. Level - Premium Purple */}
                <div className="flex flex-col items-center gap-3 cursor-pointer group shrink-0">
                    <div className="relative">
                        <div className="w-[60px] h-[60px] rounded-full p-[2px] bg-gradient-to-tr from-purple-400 via-indigo-500 to-blue-600 transition-all duration-500 shadow-xl shadow-indigo-500/20 group-hover:scale-110 active:scale-95">
                            <div className="w-full h-full rounded-full bg-black flex items-center justify-center border border-white/5 shadow-inner">
                                <Target className="h-6 w-6 text-indigo-400" />
                            </div>
                        </div>
                    </div>
                    <span className="text-[10px] text-slate-500 font-black uppercase tracking-widest group-hover:text-indigo-400 transition-colors">Level</span>
                </div>

                {/* 4. New Path - Minimalist */}
                <CreateCourseDialog>
                    <div className="flex flex-col items-center gap-3 cursor-pointer group shrink-0">
                        <div className="w-[60px] h-[60px] rounded-full p-[1px] bg-white/10 group-hover:bg-violet-500/20 transition-all duration-300 border border-white/5 group-hover:border-violet-500/40 active:scale-95">
                            <div className="w-full h-full rounded-full bg-black/40 flex items-center justify-center backdrop-blur-md">
                                <Plus className="h-6 w-6 text-slate-500 group-hover:text-violet-400 transition-colors" />
                            </div>
                        </div>
                        <span className="text-[10px] text-slate-500 font-black uppercase tracking-widest group-hover:text-violet-400 transition-colors">Add</span>
                    </div>
                </CreateCourseDialog>

                {/* 5. AI Smart Reels - Premium 3D Feel */}
                {contextualReels.map((reel, index) => (
                    <div
                        key={reel.id}
                        className="flex flex-col items-center gap-3 cursor-pointer group animate-in zoom-in duration-700 shrink-0"
                        style={{ animationDelay: `${index * 150}ms` }}
                        onClick={() => handleOpenReel(index)}
                    >
                        <div className="relative">
                            <div className="w-[60px] h-[60px] rounded-full p-[2px] bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 transition-all duration-500 shadow-2xl shadow-purple-500/20 group-hover:scale-110 active:scale-95">
                                <div className="w-full h-full rounded-full bg-black overflow-hidden border border-white/10 relative">
                                    {/* Thumbnail */}
                                    {reel.thumbnailUrl ? (
                                        <img
                                            src={reel.thumbnailUrl}
                                            alt={reel.title}
                                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 opacity-80 group-hover:opacity-100"
                                            onError={(e) => {
                                                (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1626814026160-2237a95fc5a0?w=800&q=80';
                                            }}
                                        />
                                    ) : (
                                        <div className="w-full h-full bg-black flex items-center justify-center">
                                            <PlayCircle className="h-6 w-6 text-slate-600 group-hover:text-purple-400 transition-colors" />
                                        </div>
                                    )}
                                    <div className="absolute inset-0 bg-black/20 group-hover:bg-transparent transition-colors" />
                                </div>
                            </div>
                        </div>
                        <span className="text-[10px] text-slate-500 font-black max-w-[60px] truncate text-center uppercase tracking-tighter group-hover:text-white transition-colors">
                            {reel.title}
                        </span>
                    </div>
                ))}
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
