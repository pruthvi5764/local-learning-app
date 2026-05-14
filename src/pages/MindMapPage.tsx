import { useAppStore } from "@/store/useAppStore";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Brain, Plus, Trash2, Calendar, Layout } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { SEO } from "@/components/SEO";
// Freed from Dialog imports


export default function MindMapPage() {
    const { mindMaps, deleteMindMap } = useAppStore();
    const navigate = useNavigate();

    const savedMapsList = Object.values(mindMaps).sort((a: any, b: any) => (b.createdAt || 0) - (a.createdAt || 0));

    return (
        <div className="min-h-screen bg-[#020617] text-slate-100 p-4 md:p-8 relative overflow-hidden selection:bg-indigo-500/30">
            <SEO title="Mind Map Studio" />

            {/* Background Glows */}
            <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-indigo-500/5 rounded-full blur-[140px] -z-10 animate-pulse" />
            <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-purple-500/5 rounded-full blur-[140px] -z-10" />

            <div 
                className="max-w-7xl mx-auto space-y-8 relative z-10 pb-20"
                style={{ paddingTop: 'calc(1.5rem + var(--safe-area-inset-top))' }}
            >
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 md:gap-8">
                    <div className="flex items-center gap-4 md:gap-6">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-10 w-10 md:h-12 md:w-12 rounded-xl md:rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20 transition-all shrink-0"
                            onClick={() => navigate("/")}
                        >
                            <ArrowLeft className="h-4 w-4 md:h-5 md:w-5" />
                        </Button>
                        <div>
                            <h1 className="text-2xl md:text-4xl font-black tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400 leading-tight flex items-center gap-3">
                                <Brain className="h-8 w-8 text-indigo-500" />
                                Mind Map Studio
                            </h1>
                            <p className="text-slate-400 font-medium text-[10px] md:text-base">Visualize complex topics with AI-powered diagrams.</p>
                        </div>
                    </div>

                    <div>
                        <Button
                            onClick={() => navigate("/mindmap/editor")}
                            className="w-full md:w-auto bg-indigo-600 hover:bg-indigo-700 h-11 px-6 rounded-2xl shadow-lg shadow-indigo-600/20 font-semibold transition-all hover:scale-105 active:scale-95"
                        >
                            <Plus className="h-5 w-5 mr-2" />
                            New Mind Map
                        </Button>
                    </div>
                </div>

                {/* Saved Maps Grid */}
                {savedMapsList.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {savedMapsList.map((map) => (
                            <div
                                key={map.id}
                                className="group relative bg-white/[0.03] border border-white/5 rounded-xl p-5 hover:bg-white/[0.06] hover:border-white/10 transition-all cursor-pointer overflow-hidden shadow-sm"
                                onClick={() => navigate(`/mindmap/editor/${map.id}`)}
                            >
                                <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-full"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            if (confirm("Delete this mind map?")) deleteMindMap(map.id);
                                        }}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </div>

                                <div className="flex items-center gap-4 mb-4">
                                    <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-indigo-500/20 to-purple-600/20 flex items-center justify-center border border-indigo-500/20 group-hover:scale-105 transition-transform duration-300">
                                        <Brain className="h-6 w-6 text-indigo-400" />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <h3 className="font-bold text-base truncate group-hover:text-indigo-400 transition-colors leading-tight mb-1">
                                            {map.topic}
                                        </h3>
                                        <div className="flex items-center gap-2 text-slate-500 text-xs">
                                            <Calendar className="h-3 w-3" />
                                            <span>{new Date(map.createdAt).toLocaleDateString()}</span>
                                            <span className="font-bold">•</span>
                                            <span>{map.nodes.length} nodes</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="mt-2 flex items-center text-xs text-indigo-400 font-medium opacity-0 group-hover:opacity-100 transition-opacity transform translate-y-2 group-hover:translate-y-0">
                                    Click to view diagram <ArrowLeft className="ml-1 h-3 w-3 rotate-180" />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="h-[50vh] flex flex-col items-center justify-center text-center space-y-6 border border-dashed border-white/10 rounded-3xl bg-white/[0.01]">
                        <div className="relative">
                            <div className="absolute inset-0 bg-indigo-500/20 blur-3xl rounded-full" />
                            <div className="relative h-20 w-20 bg-white/5 border border-white/10 rounded-full flex items-center justify-center mb-4 backdrop-blur-md">
                                <Layout className="h-10 w-10 text-slate-600" />
                            </div>
                        </div>
                        <div className="space-y-2 max-w-sm px-4">
                            <h2 className="text-xl font-bold text-slate-300">No mind maps yet</h2>
                            <p className="text-slate-500 text-sm">
                                Create your first visual diagram to verify your understanding of complex topics.
                            </p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
