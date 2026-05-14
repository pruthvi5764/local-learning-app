import { useState } from "react";
import { useAppStore } from "@/store/useAppStore";
import type { FeedbackSubmission } from "@/types";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Activity, Bug, CheckCircle, Cpu, Shield, AlertCircle, MessageSquare } from "lucide-react";

export default function AdminDashboard() {
    const { feedbackSubmissions, resolveFeedback, user } = useAppStore();
    const [filter, setFilter] = useState<'all' | 'bug' | 'feature' | 'open'>('all');

    // SECURITY GUARD
    const authorizedEmail = "pruthvirajsajjan57@gmail.com";

    if (!user || user.email !== authorizedEmail) {
        return (
            <div 
                className="flex flex-col items-center justify-center h-full bg-[#060b26] text-white px-6 md:px-12 font-sans overflow-hidden text-center"
                style={{ paddingTop: 'var(--safe-area-inset-top)' }}
            >
                <div className="h-24 w-24 rounded-full bg-red-500/10 flex items-center justify-center mb-6 animate-pulse">
                    <Shield className="h-10 w-10 text-red-500" />
                </div>
                <h1 className="text-4xl font-bold font-outfit mb-4">Access Denied</h1>
                <p className="text-slate-400 text-lg max-w-md mb-8">
                    This restricted command center is only accessible to authorized administrators.
                </p>
                <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 font-mono text-xs">
                    Security Level: 5 // Protocol: LOCKED
                </div>
                <Button
                    variant="ghost"
                    className="mt-8 text-slate-500 hover:text-white"
                    onClick={() => window.history.back()}
                >
                    Return to Safety
                </Button>
            </div>
        );
    }

    const handleResolve = (id: string) => {
        resolveFeedback(id);
    };

    const filteredData = feedbackSubmissions.filter(item => {
        if (filter === 'all') return true;
        if (filter === 'open') return item.status === 'open';
        return item.category === filter;
    });

    const stats = {
        total: feedbackSubmissions.length,
        bugs: feedbackSubmissions.filter(f => f.category === 'bug').length,
        open: feedbackSubmissions.filter(f => f.status === 'open').length,
        features: feedbackSubmissions.filter(f => f.category === 'feature').length
    };

    return (
        <div 
            className="flex flex-col h-full bg-[#060b26] text-white px-6 md:px-12 font-sans overflow-hidden"
            style={{ paddingTop: 'calc(1.5rem + var(--safe-area-inset-top))' }}
        >
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-4xl font-bold font-outfit mb-2 text-white flex items-center gap-3">
                        <Shield className="h-8 w-8 text-indigo-400" /> Admin Command
                    </h1>
                    <p className="text-slate-400">Local Admin Console (Secure Storage)</p>
                </div>
                <div className="flex gap-2">
                    <Button
                        variant="outline"
                        onClick={() => setFilter('all')}
                        className={`bg-[#0c1025] border-white/10 ${filter === 'all' ? 'text-indigo-400 border-indigo-500' : 'text-slate-400'}`}
                    >
                        All
                    </Button>
                    <Button
                        variant="outline"
                        onClick={() => setFilter('open')}
                        className={`bg-[#0c1025] border-white/10 ${filter === 'open' ? 'text-red-400 border-red-500' : 'text-slate-400'}`}
                    >
                        Open Issues
                    </Button>
                </div>
            </div>

            {/* Stats Row */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                <Card className="bg-[#1a1f37] border-white/5">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-slate-400">Total Feedback</CardTitle>
                        <MessageSquare className="h-4 w-4 text-indigo-400" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-white">{stats.total}</div>
                    </CardContent>
                </Card>
                <Card className="bg-[#1a1f37] border-white/5">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-slate-400">Active Bugs</CardTitle>
                        <Bug className="h-4 w-4 text-red-400" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-white">{stats.bugs}</div>
                    </CardContent>
                </Card>
                <Card className="bg-[#1a1f37] border-white/5">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-slate-400">Feature Requests</CardTitle>
                        <Activity className="h-4 w-4 text-emerald-400" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-white">{stats.features}</div>
                    </CardContent>
                </Card>
                <Card className="bg-[#1a1f37] border-white/5">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-slate-400">Pending Action</CardTitle>
                        <AlertCircle className="h-4 w-4 text-orange-400" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-white">{stats.open}</div>
                    </CardContent>
                </Card>
            </div>

            {/* Main Feed */}
            <Card className="bg-[#0c1025] border-white/5 flex-1 overflow-hidden flex flex-col">
                <CardHeader>
                    <CardTitle className="text-xl font-bold text-white border-b border-white/5 pb-4">Incoming Transmissions</CardTitle>
                </CardHeader>
                <ScrollArea className="flex-1">
                    <div className="space-y-4 p-6 pt-0">
                        {filteredData.map((item) => (
                            <div key={item.id} className="group flex flex-col md:flex-row gap-4 p-4 rounded-xl bg-[#1a1f37] hover:bg-[#1a1f37]/80 border border-white/5 transition-all">
                                {/* Status Icon */}
                                <div className="flex-shrink-0 pt-1">
                                    {item.status === 'resolved' ? (
                                        <div className="h-8 w-8 rounded-full bg-emerald-500/20 flex items-center justify-center">
                                            <CheckCircle className="h-4 w-4 text-emerald-400" />
                                        </div>
                                    ) : (
                                        <div className="h-8 w-8 rounded-full bg-red-500/20 flex items-center justify-center">
                                            <AlertCircle className="h-4 w-4 text-red-400" />
                                        </div>
                                    )}
                                </div>

                                {/* Content */}
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 mb-1">
                                        <Badge variant="outline" className={`
                                            ${item.category === 'bug' ? 'bg-red-500/10 text-red-400 border-red-500/20' :
                                                item.category === 'feature' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                                                    'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'}
                                        `}>
                                            {item.category.toUpperCase().replace('_', ' ')}
                                        </Badge>
                                        <span className="text-xs text-slate-500 font-mono">
                                            {new Date(item.timestamp).toLocaleString()}
                                        </span>
                                    </div>

                                    <h4 className="text-white font-bold mb-1 truncate">{item.message}</h4>

                                    <div className="flex flex-wrap gap-4 text-xs text-slate-400 mb-2">
                                        <div className="flex items-center gap-1">
                                            <span className="font-bold text-slate-500">USER:</span> {item.name} ({item.email})
                                        </div>
                                    </div>

                                    {/* Diagnostics Panel (Condensed) */}
                                    {item.diagnostics && (
                                        <div className="flex gap-3 bg-black/20 p-2 rounded-lg text-xs mt-2 w-fit">
                                            <div className="flex items-center gap-1 text-slate-400">
                                                <Cpu className="h-3 w-3" />
                                                <span className="text-slate-300">{item.diagnostics.provider}</span>
                                            </div>
                                            <div className="w-px bg-white/10" />
                                            <div className="flex items-center gap-1 text-slate-400">
                                                <Activity className="h-3 w-3" />
                                                <span className="text-slate-300">{item.diagnostics.model}</span>
                                            </div>
                                            <div className="w-px bg-white/10" />
                                            <div className="flex items-center gap-1 text-slate-400">
                                                <Shield className="h-3 w-3" />
                                                <span className="text-slate-300">Lvl {item.diagnostics.level}</span>
                                            </div>
                                            <div className="w-px bg-white/10" />
                                            <div className={`flex items-center gap-1 ${item.diagnostics.hasKey ? 'text-emerald-400' : 'text-red-400'}`}>
                                                <div className={`h-1.5 w-1.5 rounded-full ${item.diagnostics.hasKey ? 'bg-emerald-400' : 'bg-red-400'}`} />
                                                {item.diagnostics.hasKey ? 'Key Active' : 'No Key'}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Actions */}
                                <div className="flex items-center">
                                    {item.status !== 'resolved' && (
                                        <Button
                                            size="sm"
                                            onClick={() => handleResolve(item.id)}
                                            className="bg-emerald-600 hover:bg-emerald-700 text-white"
                                        >
                                            Mark Resolved
                                        </Button>
                                    )}
                                </div>
                            </div>
                        ))}

                        {filteredData.length === 0 && (
                            <div className="text-center py-12 text-slate-500">
                                No transmissions found for this filter.
                            </div>
                        )}
                    </div>
                </ScrollArea>
            </Card>
        </div>
    );
}
