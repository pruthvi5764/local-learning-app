
import { useAppStore } from "@/store/useAppStore";
import { Link, useNavigate } from "react-router-dom";
import { Zap, Plus, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { SEO } from "@/components/SEO";

export default function QuickNotesPage() {
    const { categories, createQuickNote } = useAppStore();
    const navigate = useNavigate();
    const [topic, setTopic] = useState("");
    const [mode, setMode] = useState<'concise' | 'deep'>('concise');

    const quickNotesCategory = categories.find(c => c.id === 'quick-notes-category');
    const quickNotes = quickNotesCategory?.topics || [];

    // Sort by recent (assuming newest is added last or via createdAt if available)
    const sortedNotes = [...quickNotes].reverse();

    const handleCreate = () => {
        if (!topic.trim()) return;
        const { categoryId, topicId, subTopicId } = createQuickNote(topic, mode);
        navigate(`/category/${categoryId}/topic/${topicId}/lesson/${subTopicId}`);
    };

    return (
        <div 
            className="min-h-screen bg-[#060b26] text-white md:p-6 pb-24 px-4"
            style={{ paddingTop: 'calc(1.5rem + var(--safe-area-inset-top))' }}
        >
            <SEO title="Quick Capture" />

            <header className="mb-8">
                <h1 className="text-3xl font-black tracking-tight mb-2 flex items-center gap-3">
                    <div className="p-2 rounded-xl bg-orange-500/20 text-orange-400">
                        <Zap className="h-6 w-6" />
                    </div>
                    Quick Capture
                </h1>
                <p className="text-slate-400 text-sm">Instant neural links for your ideas.</p>
            </header>

            {/* Input Section */}
            <div className="bg-[#0F1115]/80 backdrop-blur-xl border border-white/10 rounded-[2rem] p-6 mb-8 shadow-2xl">
                {/* Mode Selection */}
                <div className="flex gap-2 mb-4">
                    <button
                        onClick={() => setMode('concise')}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all border ${mode === 'concise' ? 'bg-orange-500/20 text-orange-400 border-orange-500/20' : 'bg-white/5 text-slate-400 border-transparent hover:bg-white/10'}`}
                    >
                        ⚡ Short Summary
                    </button>
                    <button
                        onClick={() => setMode('deep')}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all border ${mode === 'deep' ? 'bg-indigo-500/20 text-indigo-400 border-indigo-500/20' : 'bg-white/5 text-slate-400 border-transparent hover:bg-white/10'}`}
                    >
                        🧠 Deep Dive
                    </button>
                </div>

                <div className="relative group/input">
                    <Input
                        placeholder="What do you want to learn instantly?"
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        className="h-14 bg-white/5 border-white/10 focus-visible:ring-orange-500/20 text-base rounded-2xl pr-14 pl-5 transition-all hover:bg-white/10 text-white placeholder:text-slate-500 w-full"
                        onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
                        autoFocus
                    />
                    <Button
                        onClick={handleCreate}
                        disabled={!topic.trim()}
                        size="icon"
                        className="absolute right-2 top-2 h-10 w-10 bg-orange-500 hover:bg-orange-600 text-white rounded-xl transition-all active:scale-95 disabled:opacity-0 shadow-lg shadow-orange-500/20"
                    >
                        <Plus className="h-5 w-5" />
                    </Button>
                </div>
            </div>

            {/* List Section */}
            <div className="space-y-4">
                <h2 className="text-lg font-bold text-white mb-4">Your Captures</h2>

                {sortedNotes.length === 0 ? (
                    <div className="text-center py-20 opacity-50">
                        <Zap className="h-12 w-12 text-slate-600 mx-auto mb-4" />
                        <p className="text-slate-400">No quick captures yet.</p>
                    </div>
                ) : (
                    sortedNotes.map(note => (
                        <Link
                            to={`/category/${quickNotesCategory?.id}/topic/${note.id}`}
                            key={note.id}
                            className="block bg-white/[0.03] border border-white/5 rounded-2xl p-4 hover:bg-white/[0.06] hover:border-orange-500/30 transition-all group"
                        >
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                    <div className="h-10 w-10 rounded-lg bg-orange-500/10 flex items-center justify-center text-orange-400 group-hover:scale-110 transition-transform">
                                        <Zap className="h-5 w-5" />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-white text-lg leading-tight group-hover:text-orange-400 transition-colors">{note.title}</h3>
                                        <div className="flex items-center gap-2 mt-1">
                                            <span className="text-[10px] uppercase font-bold text-slate-500">{note.subtopics?.length || 0} Modules</span>
                                        </div>
                                    </div>
                                </div>
                                <ArrowRight className="text-slate-600 group-hover:text-orange-400 transition-colors" />
                            </div>
                        </Link>
                    ))
                )}
            </div>
        </div>
    );
}
