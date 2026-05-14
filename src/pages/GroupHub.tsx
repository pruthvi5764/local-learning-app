import { useState } from 'react';
import { useCommunityStore } from '@/store/useCommunityStore';
import { ProjectFinder } from '@/components/community/ProjectFinder';
import { GroupsView } from '@/components/community/GroupsView';
import { GroupChatView } from '@/components/community/GroupChatView';
import { Button } from '@/components/ui/button';
import { Rocket, Users, ArrowLeft, ArrowRight, CircuitBoard } from 'lucide-react';
import { SEO } from '@/components/SEO';

export default function GroupHub() {
    const { activeGroupId } = useCommunityStore();
    const [viewMode, setViewMode] = useState<'hub' | 'squads' | 'groups'>('hub');

    // If inside a group chat, show the chat view full screen
    if (activeGroupId) {
        return <GroupChatView />;
    }

    // Main Hub Landing Page
    if (viewMode === 'hub') {
        return (
            <div 
                className="w-full h-[800px] rounded-3xl md:h-[600px] flex flex-col items-center justify-center px-6 relative overflow-hidden bg-slate-950 border border-white/10 shadow-2xl"
                style={{ paddingTop: 'calc(1.5rem + var(--safe-area-inset-top))' }}
            >
                <SEO title="Nexus Hub | Groups & Squads" description="Find your squad or join a study group in the Nexus Hub." />
                {/* Premium Background FX */}
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-indigo-900/20 via-slate-950 to-slate-950 -z-10" />
                <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-purple-500/10 rounded-full blur-3xl animate-pulse-slow -z-10" />
                <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-blue-500/10 rounded-full blur-3xl animate-pulse-slow delay-1000 -z-10" />

                <div className="text-center space-y-6 mb-16 animate-in fade-in slide-in-from-top-10 duration-700 max-w-2xl">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-mono text-blue-300 mb-4">
                        <CircuitBoard className="h-3 w-3" /> NETWORK_PROTOCOL_INITIATED
                    </div>
                    <h1 className="text-5xl md:text-7xl font-black tracking-tighter text-white drop-shadow-2xl">
                        <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400">
                            Nexus Hub
                        </span>
                    </h1>
                    <p className="text-lg text-slate-400 font-light leading-relaxed">
                        Connect with the hive mind. Find your squad to build the next big thing, or join a study group to master your craft.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-5xl px-4">
                    {/* Squads Card */}
                    <div
                        onClick={() => setViewMode('squads')}
                        className="group relative cursor-pointer h-80 rounded-3xl overflow-hidden border border-white/10 bg-slate-900/50 backdrop-blur-xl transition-all duration-500 hover:scale-[1.02] hover:shadow-2xl hover:shadow-purple-500/20"
                    >
                        <div className="absolute inset-0 bg-gradient-to-br from-purple-600/20 to-indigo-600/20 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                        <div className="absolute inset-0 p-8 flex flex-col justify-between z-10">
                            <div>
                                <div className="h-14 w-14 rounded-2xl bg-purple-500/20 flex items-center justify-center mb-6 text-purple-400 group-hover:scale-110 transition-transform duration-500">
                                    <Rocket className="h-7 w-7" />
                                </div>
                                <h2 className="text-3xl font-bold text-white mb-2 group-hover:text-purple-300 transition-colors">Find a Squad</h2>
                                <p className="text-slate-400 text-sm leading-relaxed">
                                    Browse open projects, join hackathon teams, and collaborate on real-world software.
                                </p>
                            </div>
                            <div className="flex items-center text-purple-400 font-semibold group-hover:translate-x-2 transition-transform">
                                Launch Project Finder <ArrowRight className="ml-2 h-4 w-4" />
                            </div>
                        </div>
                        {/* Decorative Grid */}
                        <div className="absolute inset-0 bg-grid-white/5 mask-linear-gradient-to-b opacity-50" />
                    </div>

                    {/* Study Groups Card */}
                    <div
                        onClick={() => setViewMode('groups')}
                        className="group relative cursor-pointer h-80 rounded-3xl overflow-hidden border border-white/10 bg-slate-900/50 backdrop-blur-xl transition-all duration-500 hover:scale-[1.02] hover:shadow-2xl hover:shadow-blue-500/20"
                    >
                        <div className="absolute inset-0 bg-gradient-to-br from-blue-600/20 to-cyan-600/20 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                        <div className="absolute inset-0 p-8 flex flex-col justify-between z-10">
                            <div>
                                <div className="h-14 w-14 rounded-2xl bg-blue-500/20 flex items-center justify-center mb-6 text-blue-400 group-hover:scale-110 transition-transform duration-500">
                                    <Users className="h-7 w-7" />
                                </div>
                                <h2 className="text-3xl font-bold text-white mb-2 group-hover:text-blue-300 transition-colors">Study Groups</h2>
                                <p className="text-slate-400 text-sm leading-relaxed">
                                    Join topic-based communities. Share notes, voice chat, and learn together in real-time.
                                </p>
                            </div>
                            <div className="flex items-center text-blue-400 font-semibold group-hover:translate-x-2 transition-transform">
                                Browse Communities <ArrowRight className="ml-2 h-4 w-4" />
                            </div>
                        </div>
                        {/* Decorative Grid */}
                        <div className="absolute inset-0 bg-grid-white/5 mask-linear-gradient-to-b opacity-50" />
                    </div>
                </div>
            </div>
        );
    }

    // Detailed Views (Squads or Groups)
    return (
        <div className="flex flex-col w-full min-h-[600px] bg-transparent">
            <SEO title={viewMode === 'squads' ? "Squads - Project Finder" : "Study Groups"} />
            {/* Header */}
            <div 
                className="sticky top-0 z-40 bg-background/80 backdrop-blur-md border-b flex items-center justify-between px-6 animate-in slide-in-from-top-2"
                style={{ 
                    paddingTop: 'calc(1rem + var(--safe-area-inset-top))',
                    paddingBottom: '1rem'
                }}
            >
                <Button variant="ghost" className="gap-2 text-muted-foreground hover:text-foreground" onClick={() => setViewMode('hub')}>
                    <ArrowLeft className="h-4 w-4" /> Back to Nexus
                </Button>
                <div className="flex gap-2">
                    <Button
                        variant={viewMode === 'squads' ? 'default' : 'ghost'}
                        onClick={() => setViewMode('squads')}
                        className={viewMode === 'squads' ? 'bg-purple-600 hover:bg-purple-700' : ''}
                    >
                        <Rocket className="mr-2 h-4 w-4" /> Squads
                    </Button>
                    <Button
                        variant={viewMode === 'groups' ? 'default' : 'ghost'}
                        onClick={() => setViewMode('groups')}
                        className={viewMode === 'groups' ? 'bg-blue-600 hover:bg-blue-700' : ''}
                    >
                        <Users className="mr-2 h-4 w-4" /> Groups
                    </Button>
                </div>
            </div>

            <main className="flex-1 container max-w-6xl mx-auto p-6 animate-in fade-in duration-500">
                {viewMode === 'squads' ? <ProjectFinder /> : <GroupsView />}
            </main>
        </div>
    );
}
