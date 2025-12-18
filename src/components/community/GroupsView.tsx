import { useState } from 'react';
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

export function GroupsView() {
    const { groups, addGroup, requestToJoinGroup, setActiveGroup, setLiveStudioOpen } = useCommunityStore();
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
            imageUrl: "" // Optional placeholder
        });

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

    const handleJoinClick = (groupId: string, isJoined: boolean, hasRequested: boolean | undefined) => {
        if (isJoined) {
            setActiveGroup(groupId); // Enter group
            useCommunityStore.getState().setActiveGroupTab('chat'); // Reset to chat tab to avoid blank state
        } else if (!hasRequested) {
            requestToJoinGroup(groupId); // Request to join
        }
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            {/* Cleaner Header - removed heavy gradients */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 pb-4 border-b">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">Study Groups</h2>
                    <p className="text-muted-foreground mt-1">Find your squad, share knowledge, and build together.</p>
                </div>
                <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                    <DialogTrigger asChild>
                        <Button className="rounded-full font-semibold shadow-sm">
                            <Plus className="w-4 h-4 mr-2" />
                            Create Group
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Create a New Group</DialogTitle>
                            <DialogDescription>
                                Start a new community for learning and building.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                            <div className="space-y-2">
                                <Label htmlFor="name">Group Name</Label>
                                <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., React Learners" />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="topic">Topic</Label>
                                <Select value={topic} onValueChange={setTopic}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select a topic" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {topics.filter(t => t !== "All").map(t => (
                                            <SelectItem key={t} value={t}>{t}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="description">Description</Label>
                                <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What is this group about?" />
                            </div>
                        </div>
                        <DialogFooter>
                            <Button onClick={handleCreate}>Create Group</Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>

            {/* Controls */}
            <div className="flex gap-3 flex-col sm:flex-row">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Search groups..."
                        className="pl-9 h-10 bg-muted/30 border-0 focus-visible:ring-1 focus-visible:ring-primary/20"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>
                <Select value={selectedTopic} onValueChange={setSelectedTopic}>
                    <SelectTrigger className="w-full sm:w-[180px] h-10 border-0 bg-muted/30">
                        <SelectValue placeholder="Topic" />
                    </SelectTrigger>
                    <SelectContent>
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
                            "group relative overflow-hidden rounded-xl border bg-card text-card-foreground shadow-sm transition-all hover:shadow-md hover:border-primary/20",
                            "flex flex-col md:block" // Force flex col on mobile
                        )}
                    >
                        {/* Mobile Compact View (built into structure) */}
                        <div className="p-5 flex flex-col h-full">
                            <div className="flex justify-between items-start mb-3">
                                <div className="space-y-1">
                                    <div className="flex items-center gap-2">
                                        <h3 className="font-bold text-lg leading-none group-hover:text-primary transition-colors">
                                            {group.name}
                                        </h3>
                                        {group.isJoined && <Badge variant="secondary" className="text-[10px] h-5 px-1.5">Joined</Badge>}
                                    </div>
                                    <Badge variant="outline" className="font-normal text-xs text-muted-foreground border-transparent bg-muted/50 px-2 py-0">
                                        {group.topic}
                                    </Badge>
                                </div>
                                <div className="flex items-center text-xs text-muted-foreground bg-muted/30 px-2 py-1 rounded-full">
                                    <Users className="w-3 h-3 mr-1" />
                                    {group.members}
                                </div>
                            </div>

                            <p className="text-sm text-muted-foreground line-clamp-2 mb-4 flex-1">
                                {group.description}
                            </p>

                            <div className="flex items-center gap-2 mt-auto pt-4 border-t border-border/40">
                                <Button
                                    className={cn("flex-1 h-9 shadow-sm", group.isJoined ? "bg-muted text-foreground hover:bg-muted/80" : "")}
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
                                            setActiveGroup(group.id);
                                            setLiveStudioOpen(true);
                                        }}
                                        className="h-9 w-9 border-indigo-200 text-indigo-600 hover:bg-indigo-50 dark:border-indigo-900/50 dark:text-indigo-400"
                                    >
                                        <Video className="w-4 h-4" />
                                    </Button>
                                )}
                            </div>
                        </div>
                    </div>
                ))}

                {filteredGroups.length === 0 && (
                    <div className="col-span-full flex flex-col items-center justify-center py-16 text-center border-2 border-dashed rounded-xl">
                        <Users className="h-10 w-10 text-muted-foreground/30 mb-4" />
                        <h3 className="text-lg font-semibold">No groups found</h3>
                        <p className="text-sm text-muted-foreground mb-4">Try adjusting your filters or create a new one.</p>
                        <Button variant="outline" onClick={() => { setSearchQuery(""); setSelectedTopic("All"); }}>
                            Clear Filters
                        </Button>
                    </div>
                )}
            </div>
        </div>
    );
}
