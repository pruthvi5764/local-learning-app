import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCommunityStore } from '@/store/useCommunityStore';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Users, ArrowRight, Plus, Search, CheckCircle2, Video } from 'lucide-react';
import { cn } from "@/lib/utils";
import { Haptics, ImpactStyle } from '@capacitor/haptics';

export function GroupsView() {
    const { groups, addGroup, requestToJoinGroup, setActiveGroup, setLiveStudioOpen } = useCommunityStore();
    const navigate = useNavigate();
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [name, setName] = useState("");
    const [topic, setTopic] = useState("");
    const [description, setDescription] = useState("");

    // Search & Filter State
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedTopic, setSelectedTopic] = useState("All");

    const topics = ["All", "React", "Python", "System Design", "DevOps", "Data Science", "Mobile"];

    const handleCreate = () => {
        if (!name || !topic || !description) return;

        addGroup({
            name,
            topic,
            description,
            type: 'study',
            timestamp: Date.now(),
            imageUrl: "" // Optional placeholder
        } as any);

        setIsCreateOpen(false);
        setName("");
        setTopic("");
        setDescription("");
    };

    // Filter Logic
    const filteredGroups = groups.filter(group => {
        const matchesSearch = group.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            group.description.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesTopic = selectedTopic === "All" || group.topic === selectedTopic;
        return matchesSearch && matchesTopic;
    });

    const handleJoinClick = async (groupId: string, isJoined: boolean, hasRequested: boolean | undefined) => {
        try { await Haptics.impact({ style: ImpactStyle.Medium }); } catch (e) { }
        if (isJoined) {
            navigate(`/squad/${groupId}`);
        } else if (!hasRequested) {
            requestToJoinGroup(groupId); // Request to join
        }
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            {/* Cleaner Header - removed heavy gradients */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 pb-4 border-b border-slate-800">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight text-white">Study Groups</h2>
                    <p className="text-slate-400 mt-1">Find your squad, share knowledge, and build together.</p>
                </div>
                <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                    <DialogTrigger asChild>
                        <Button className="rounded-full font-semibold shadow-sm bg-indigo-600 hover:bg-indigo-700 text-white">
                            <Plus className="w-4 h-4 mr-2" />
                            Create Group
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="bg-slate-900 border-slate-800 text-slate-200">
                        <DialogHeader>
                            <DialogTitle className="text-white">Create a New Group</DialogTitle>
                            <DialogDescription className="text-slate-400">
                                Start a new community for learning and building.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                            <div className="space-y-2">
                                <Label htmlFor="name" className="text-slate-300">Group Name</Label>
                                <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., React Learners" className="bg-slate-950 border-slate-800 text-slate-200" />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="topic" className="text-slate-300">Topic</Label>
                                <Select value={topic} onValueChange={setTopic}>
                                    <SelectTrigger className="bg-slate-950 border-slate-800 text-slate-200">
                                        <SelectValue placeholder="Select a topic" />
                                    </SelectTrigger>
                                    <SelectContent className="bg-slate-900 border-slate-800 text-slate-200">
                                        {topics.filter(t => t !== "All").map(t => (
                                            <SelectItem key={t} value={t}>{t}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="description" className="text-slate-300">Description</Label>
                                <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What is this group about?" className="bg-slate-950 border-slate-800 text-slate-200" />
                            </div>
                        </div>
                        <DialogFooter>
                            <Button onClick={handleCreate} className="bg-indigo-600 hover:bg-indigo-700 text-white">Create Group</Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>

            {/* Controls */}
            <div className="flex gap-3 flex-col sm:flex-row">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                    <Input
                        placeholder="Search groups..."
                        className="pl-9 h-10 bg-slate-900 border-slate-800 text-slate-200 focus-visible:ring-1 focus-visible:ring-indigo-500"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>
                <Select value={selectedTopic} onValueChange={setSelectedTopic}>
                    <SelectTrigger className="w-full sm:w-[180px] h-10 border-slate-800 bg-slate-900 text-slate-200">
                        <SelectValue placeholder="Topic" />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-900 border-slate-800 text-slate-200">
                        {topics.map(t => (
                            <SelectItem key={t} value={t}>{t}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            {/* Responsive List/Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredGroups.map(group => (
                    <div
                        key={group.id}
                        className={cn(
                            "group relative overflow-hidden rounded-xl border bg-slate-900 border-slate-800 text-slate-200 shadow-sm transition-all hover:shadow-md hover:border-indigo-500/30",
                            "flex flex-col md:block" // Force flex col on mobile
                        )}
                    >
                        {/* Mobile Compact View (built into structure) */}
                        <div className="p-5 flex flex-col h-full">
                            <div className="flex justify-between items-start mb-3">
                                <div className="space-y-1">
                                    <div className="flex items-center gap-2">
                                        <h3 className="font-bold text-lg leading-none group-hover:text-indigo-400 transition-colors">
                                            {group.name}
                                        </h3>
                                        {group.isJoined && <Badge variant="secondary" className="text-[10px] h-5 px-1.5 bg-indigo-950/50 text-indigo-400 border border-indigo-500/20">Joined</Badge>}
                                    </div>
                                    <Badge variant="outline" className="font-normal text-xs text-slate-400 border-transparent bg-slate-800 px-2 py-0">
                                        {group.topic}
                                    </Badge>
                                </div>
                                <div className="flex items-center text-xs text-slate-400 bg-slate-800 px-2 py-1 rounded-full">
                                    <Users className="w-3 h-3 mr-1" />
                                    {group.members}
                                </div>
                            </div>

                            <p className="text-sm text-slate-400 line-clamp-2 mb-4 flex-1">
                                {group.description}
                            </p>

                            <div className="flex items-center gap-2 mt-auto pt-4 border-t border-slate-800">
                                <Button
                                    className={cn("flex-1 h-9 shadow-sm", group.isJoined ? "bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white" : "bg-indigo-600 text-white hover:bg-indigo-700")}
                                    variant={group.isJoined ? "ghost" : "default"}
                                    onClick={() => handleJoinClick(group.id, group.isJoined, group.hasRequested)}
                                    disabled={group.hasRequested}
                                >
                                    {group.isJoined ? (
                                        <span className="flex items-center">Open Chat <ArrowRight className="w-4 h-4 ml-2 opacity-50" /></span>
                                    ) : group.hasRequested ? (
                                        <span className="flex items-center">Requested <CheckCircle2 className="w-4 h-4 ml-2" /></span>
                                    ) : (
                                        <span className="flex items-center">Join <Plus className="w-4 h-4 ml-2" /></span>
                                    )}
                                </Button>

                                {group.isJoined && (
                                    <Button
                                        variant="outline"
                                        size="icon"
                                        title="Join Live Room"
                                        onClick={() => {
                                            setLiveStudioOpen(true);
                                            navigate(`/squad/${group.id}`);
                                        }}
                                        className="h-9 w-9 border-indigo-500/30 text-indigo-400 hover:bg-indigo-950/30 bg-slate-900"
                                    >
                                        <Video className="w-4 h-4" />
                                    </Button>
                                )}
                            </div>
                        </div>
                    </div>
                ))}

                {filteredGroups.length === 0 && (
                    <div className="col-span-full flex flex-col items-center justify-center py-16 text-center border-2 border-dashed border-slate-800 rounded-xl bg-slate-900/50">
                        <Users className="h-10 w-10 text-slate-600 mb-4" />
                        <h3 className="text-lg font-semibold text-slate-300">No groups found</h3>
                        <p className="text-sm text-slate-500 mb-4">Try adjusting your filters or create a new one.</p>
                        <Button variant="outline" onClick={() => { setSearchQuery(""); setSelectedTopic("All"); }} className="border-slate-800 text-indigo-400 hover:bg-slate-800 hover:text-indigo-300">
                            Clear Filters
                        </Button>
                    </div>
                )}
            </div>
        </div>
    );
}
