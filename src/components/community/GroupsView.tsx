import { useState } from 'react';
import { useCommunityStore } from '@/store/useCommunityStore';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Users, FolderGit2, ArrowRight, Plus, Search, Clock, CheckCircle2, Video } from 'lucide-react';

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
            // In a real app, this would show a toast. For MVP, button state updates.
        }
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div className="bg-gradient-to-r from-blue-500/10 to-purple-500/10 p-6 rounded-xl border border-blue-200 dark:border-blue-900/50 space-y-4">
                <div className="flex flex-col md:flex-row justify-between items-end md:items-center gap-4">
                    <div>
                        <h2 className="text-2xl font-bold mb-2">Find Your Squad</h2>
                        <p className="text-muted-foreground">Join a community to build, learn, and grow together.</p>
                    </div>
                    <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                        <DialogTrigger asChild>
                            <Button>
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

                <div className="flex gap-4 flex-col sm:flex-row">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Search groups..."
                            className="pl-9"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                    <Select value={selectedTopic} onValueChange={setSelectedTopic}>
                        <SelectTrigger className="w-[180px]">
                            <SelectValue placeholder="Filter by Topic" />
                        </SelectTrigger>
                        <SelectContent>
                            {topics.map(t => (
                                <SelectItem key={t} value={t}>{t}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredGroups.map(group => (
                    <Card key={group.id} className="flex flex-col hover:shadow-lg transition-shadow duration-300">
                        <CardHeader>
                            <div className="flex justify-between items-start mb-2">
                                <Badge variant="secondary" className="mb-2">{group.topic}</Badge>
                                <div className="flex items-center text-sm text-muted-foreground">
                                    <Users className="w-4 h-4 mr-1" />
                                    {group.members}
                                </div>
                            </div>
                            <CardTitle className="text-xl">{group.name}</CardTitle>
                            <CardDescription className="line-clamp-2 min-h-[40px]">
                                {group.description}
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="flex-1">
                            <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
                                <div className="flex items-center">
                                    <FolderGit2 className="w-4 h-4 mr-1" />
                                    {group.projects} Projects
                                </div>
                                {/* Mock activity indicator */}
                                <div className="flex items-center text-green-500">
                                    <Clock className="w-3 h-3 mr-1" />
                                    Active now
                                </div>
                            </div>
                        </CardContent>
                        <CardFooter>
                            <div className="flex gap-2 w-full">
                                <Button
                                    className="flex-1"
                                    variant={group.isJoined ? "secondary" : "default"}
                                    onClick={() => handleJoinClick(group.id, group.isJoined, group.hasRequested)}
                                    disabled={group.hasRequested}
                                >
                                    {group.isJoined ? (
                                        <>Enter Group <ArrowRight className="w-4 h-4 ml-2" /></>
                                    ) : group.hasRequested ? (
                                        <>Requested <CheckCircle2 className="w-4 h-4 ml-2" /></>
                                    ) : (
                                        <>Join Community <Plus className="w-4 h-4 ml-2" /></>
                                    )}
                                </Button>
                                {group.isJoined && (
                                    <Button
                                        variant="outline"
                                        size="icon"
                                        title="Join Video Chat"
                                        onClick={() => {
                                            setActiveGroup(group.id);
                                            setLiveStudioOpen(true);
                                        }}
                                        className="text-indigo-500 hover:text-indigo-600 hover:bg-indigo-50 border-indigo-200 dark:border-indigo-900"
                                    >
                                        <Video className="w-4 h-4" />
                                    </Button>
                                )}
                            </div>
                        </CardFooter>
                    </Card>
                ))}

                {filteredGroups.length === 0 && (
                    <div className="col-span-full text-center py-12 text-muted-foreground">
                        <p>No groups found matching your criteria.</p>
                        <Button variant="link" onClick={() => { setSearchQuery(""); setSelectedTopic("All"); }}>Clear filters</Button>
                    </div>
                )}
            </div>
        </div>
    );
}
