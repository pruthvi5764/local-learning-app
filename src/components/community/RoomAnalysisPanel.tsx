import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";

import { analyzeGroupSession, type RoomAnalysisResult } from "@/lib/ai-service";
import type { GroupMessage } from "@/types";
import { Sparkles, Loader2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface RoomAnalysisPanelProps {
    messages: GroupMessage[];
    onClose: () => void;
    onAddTask: (taskTitle: string, status: string) => void;
}

export function RoomAnalysisPanel({ messages, onClose, onAddTask }: RoomAnalysisPanelProps) {
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [result, setResult] = useState<RoomAnalysisResult | null>(null);
    const [error, setError] = useState<string | null>(null);

    const handleAnalyze = async () => {
        setIsAnalyzing(true);
        setError(null);
        try {
            // Mock user interests for now, ideally fetch from profile
            const interests = ["React", "Frontend", "UI/UX"];
            const role = "Frontend Developer";

            const data = await analyzeGroupSession(messages, interests, role);
            setResult(data);
        } catch (err) {
            console.error(err);
            setError("Failed to analyze room session. Please check your connection and try again.");
        } finally {
            setIsAnalyzing(false);
        }
    };

    return (
        <div className="absolute top-0 right-0 bottom-0 w-80 bg-slate-900/95 backdrop-blur-xl border-l border-white/10 shadow-2xl z-50 flex flex-col animate-in slide-in-from-right duration-300">
            {/* Header */}
            <div className="p-4 border-b border-white/10 flex justify-between items-center bg-indigo-500/10">
                <h3 className="font-bold text-white flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-indigo-400" />
                    AI Room Analyst
                </h3>
                <Button variant="ghost" size="icon" onClick={onClose} className="h-6 w-6 rounded-full hover:bg-white/10">
                    <X className="h-4 w-4" />
                </Button>
            </div>

            <ScrollArea className="flex-1 p-4">
                {!result && !isAnalyzing && (
                    <div className="flex flex-col items-center justify-center h-64 text-center space-y-4">
                        <div className="bg-indigo-500/20 p-4 rounded-full ring-1 ring-indigo-500/40">
                            <Sparkles className="h-8 w-8 text-indigo-400" />
                        </div>
                        <div className="space-y-2">
                            <h4 className="font-semibold text-white">Analyze Live Session</h4>
                            <p className="text-sm text-muted-foreground px-4">
                                Get a quick summary and extract personalized tasks from the chat history.
                            </p>
                        </div>
                        <Button onClick={handleAnalyze} className="bg-indigo-600 hover:bg-indigo-700">
                            Start Analysis
                        </Button>
                    </div>
                )}

                {isAnalyzing && (
                    <div className="flex flex-col items-center justify-center h-64 text-center space-y-4">
                        <Loader2 className="h-8 w-8 text-indigo-400 animate-spin" />
                        <p className="text-sm text-muted-foreground animate-pulse">
                            Reading room context...
                        </p>
                    </div>
                )}

                {error && (
                    <div className="flex flex-col items-center justify-center h-64 text-center space-y-4">
                        <div className="bg-red-500/10 p-4 rounded-full border border-red-500/20">
                            <X className="h-8 w-8 text-red-400" />
                        </div>
                        <div className="space-y-2">
                            <h4 className="font-semibold text-white">Analysis Failed</h4>
                            <p className="text-xs text-red-400/80 px-4">
                                {error}
                            </p>
                        </div>
                        <Button onClick={handleAnalyze} variant="outline" className="border-white/10 text-white hover:bg-white/5">
                            Try Again
                        </Button>
                    </div>
                )}

                {result && (
                    <div className="space-y-6">
                        {/* Summary Section */}
                        <div className="space-y-2">
                            <h4 className="text-xs font-bold text-indigo-300 uppercase tracking-widest">
                                Session Summary
                            </h4>
                            <div className="bg-white/5 rounded-lg p-3 text-sm text-slate-300 leading-relaxed border border-white/5">
                                {result.summary}
                            </div>
                        </div>

                        {/* Action Items Section */}
                        <div className="space-y-3">
                            <h4 className="text-xs font-bold text-indigo-300 uppercase tracking-widest flex justify-between items-center">
                                Suggested Tasks
                                <Badge variant="outline" className="border-indigo-500/30 text-indigo-400">
                                    {result.actionItems.length}
                                </Badge>
                            </h4>

                            {result.actionItems.map((item, idx) => (
                                <Card key={idx} className={`bg-slate-800/50 border-white/5 ${item.relevantToUser ? 'ring-1 ring-indigo-500/30' : 'opacity-80'}`}>
                                    <CardContent className="p-3 space-y-2">
                                        <div className="flex items-start gap-2">
                                            <Checkbox
                                                id={`task-${idx}`}
                                                onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                                                    if (e.target.checked) {
                                                        onAddTask(item.task, 'todo');
                                                    }
                                                }}
                                                className="mt-1 border-white/20 data-[state=checked]:bg-indigo-500 data-[state=checked]:border-indigo-500"
                                            />
                                            <div className="flex-1 space-y-1">
                                                <label
                                                    htmlFor={`task-${idx}`}
                                                    className="text-sm font-medium text-slate-200 leading-tight block cursor-pointer select-none"
                                                >
                                                    {item.task}
                                                </label>
                                                <p className="text-[10px] text-muted-foreground">
                                                    {item.reason}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex gap-2 pl-6">
                                            <Badge variant="secondary" className={`text-[10px] h-4 px-1 ${item.priority === 'High' ? 'bg-red-500/20 text-red-400' :
                                                item.priority === 'Medium' ? 'bg-yellow-500/20 text-yellow-400' :
                                                    'bg-blue-500/20 text-blue-400'
                                                }`}>
                                                {item.priority}
                                            </Badge>
                                            {item.relevantToUser && (
                                                <Badge variant="secondary" className="text-[10px] h-4 px-1 bg-indigo-500/20 text-indigo-400">
                                                    Recommended
                                                </Badge>
                                            )}
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>

                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleAnalyze}
                            className="w-full border-indigo-500/20 text-indigo-400 hover:bg-indigo-500/10 hover:text-indigo-300"
                        >
                            Refresh Analysis
                        </Button>
                    </div>
                )}
            </ScrollArea>
        </div>
    );
}
