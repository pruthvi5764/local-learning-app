import { useState } from 'react';
import { useCommunityStore } from '@/store/useCommunityStore';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Search, Plus, ThumbsUp, Users, Rocket, Sparkles, Filter, CheckCircle2, Briefcase } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function ProjectFinder() {
    const { projects, toggleProjectLike, joinProject, addProject, setActiveGroup, setActiveGroupTab } = useCommunityStore();
    const [searchQuery, setSearchQuery] = useState("");
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [activeTab, setActiveTab] = useState("all");
    const [roleFilter, setRoleFilter] = useState("all");

    // New Project Form State
    const [newTitle, setNewTitle] = useState("");
    const [newDesc, setNewDesc] = useState("");
    const [newTags, setNewTags] = useState("");
    const [newRoles, setNewRoles] = useState("");

    // Filter Logic
    const filteredProjects = projects.filter(p => {
        const matchesSearch = p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            p.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));

        const matchesRole = roleFilter === "all" || p.lookingFor.some(r => r.toLowerCase().includes(roleFilter.toLowerCase()));

        // Tab Filter
        if (activeTab === 'my_squads') {
            // Mock logic: In real app, check if user ID is in members or is author
            // For now, check if spotsLeft < original (meaning someone joined) or simple 'joined' flag if available
            // Since we don't have explicit 'isJoined' on projects yet, we'll assume matching active group or liked for demo
            return matchesSearch && (p.hasLiked || p.groupId === 'g1');
        }

        return matchesSearch && matchesRole;
    });

    const handleCreate = () => {
        if (!newTitle || !newDesc) return;

        addProject({
            title: newTitle,
            description: newDesc,
            authorName: "You", // In real app, get from Auth
            tags: newTags.split(',').map(t => t.trim()).filter(Boolean),
            lookingFor: newRoles.split(',').map(r => r.trim()).filter(Boolean),
            spotsLeft: 3 // Default
        });

        setIsCreateOpen(false);
        setNewTitle("");
        setNewDesc("");
        setNewTags("");
        setNewRoles("");
    };

    return (
        <div className="space-y-6">
            {/* Header / Search Actions */}
            <div className="flex flex-col gap-6">
                <div className="flex flex-col md:flex-row gap-4 justify-between items-end md:items-center bg-muted/30 p-6 rounded-2xl border border-border/50">
                    <div className="space-y-1">
                        <h2 className="text-2xl font-bold flex items-center gap-2">
                            <Rocket className="h-6 w-6 text-primary" />
                            Find Your Squad
                        </h2>
                        <p className="text-muted-foreground text-sm"> Collaborate on real projects to build your portfolio.</p>
                    </div>

                    <div className="flex w-full md:w-auto gap-3">
                        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                            <DialogTrigger asChild>
                                <Button className="gap-2 shadow-lg hover:scale-105 transition-all">
                                    <Plus className="h-4 w-4" /> Post Idea
                                </Button>
                            </DialogTrigger>
                            <DialogContent className="sm:max-w-[500px]">
                                <DialogHeader>
                                    <DialogTitle>Post a Project Idea</DialogTitle>
                                    <DialogDescription>
                                        Describe what you want to build and who you need.
                                    </DialogDescription>
                                </DialogHeader>
                                <div className="grid gap-4 py-4">
                                    <div className="grid gap-2">
                                        <label>Project Title</label>
                                        <Input placeholder="e.g. AI Travel Planner" value={newTitle} onChange={e => setNewTitle(e.target.value)} />
                                    </div>
                                    <div className="grid gap-2">
                                        <label>Description</label>
                                        <Textarea placeholder="What are you building?" value={newDesc} onChange={e => setNewDesc(e.target.value)} />
                                    </div>
                                    <div className="grid gap-2">
                                        <label>Tags (comma separated)</label>
                                        <Input placeholder="React, Node, AI..." value={newTags} onChange={e => setNewTags(e.target.value)} />
                                    </div>
                                    <div className="grid gap-2">
                                        <label>Looking For (comma separated)</label>
                                        <Input placeholder="Frontend Dev, Designer..." value={newRoles} onChange={e => setNewRoles(e.target.value)} />
                                    </div>
                                </div>
                                <DialogFooter>
                                    <Button onClick={handleCreate}>Post Project</Button>
                                </DialogFooter>
                            </DialogContent>
                        </Dialog>
                    </div>
                </div>

                {/* Filters & Tabs */}
                <div className="flex flex-col md:flex-row gap-4 md:items-center justify-between">
                    <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full md:w-auto">
                        <TabsList className="bg-muted/50">
                            <TabsTrigger value="all">All Projects</TabsTrigger>
                            <TabsTrigger value="my_squads">My Squads</TabsTrigger>
                            <TabsTrigger value="recommended">Recommended</TabsTrigger>
                        </TabsList>
                    </Tabs>

                    <div className="flex gap-2 items-center flex-1 md:flex-none">
                        <div className="relative flex-1 md:w-64">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Search projects by tech..."
                                className="pl-9 h-10"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>
                        <Select value={roleFilter} onValueChange={setRoleFilter}>
                            <SelectTrigger className="w-[140px] h-10">
                                <Filter className="mr-2 h-4 w-4" />
                                <SelectValue placeholder="Role" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Roles</SelectItem>
                                <SelectItem value="frontend">Frontend</SelectItem>
                                <SelectItem value="backend">Backend</SelectItem>
                                <SelectItem value="design">Designer</SelectItem>
                                <SelectItem value="ai">AI/ML</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            </div>

            {/* Projects Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredProjects.length === 0 ? (
                    <div className="col-span-full py-12 text-center text-muted-foreground border-2 border-dashed rounded-xl">
                        <Rocket className="h-12 w-12 mx-auto mb-4 opacity-50" />
                        <p>No squads found matching your filters.</p>
                        <Button variant="link" onClick={() => { setSearchQuery(""); setRoleFilter("all"); setActiveTab("all") }}>Clear filters</Button>
                    </div>
                ) : (
                    filteredProjects.map(project => (
                        <Card
                            key={project.id}
                            className="flex flex-col hover:border-primary/50 transition-all duration-300 bg-card/50 backdrop-blur-sm cursor-pointer group/card hover:shadow-lg"
                            onClick={() => {
                                setActiveGroup(project.id);
                                setActiveGroupTab('project');
                            }}
                        >
                            <CardHeader className="pb-3">
                                <div className="flex justify-between items-start">
                                    <div>
                                        <div className="flex items-center gap-2 mb-2">
                                            <Badge variant="outline" className="text-xs font-normal border-primary/20 text-primary bg-primary/5">
                                                {formatDistanceToNow(project.timestamp, { addSuffix: true })}
                                            </Badge>
                                            {project.spotsLeft === 0 && (
                                                <Badge variant="secondary" className="bg-red-500/10 text-red-500 border-red-500/20">Full</Badge>
                                            )}
                                        </div>
                                        <CardTitle className="text-xl group-hover/card:text-primary transition-colors">{project.title}</CardTitle>
                                    </div>
                                    <Avatar className="h-8 w-8 ring-2 ring-background">
                                        <AvatarFallback className="bg-gradient-to-br from-indigo-500 to-purple-500 text-white text-xs">
                                            {project.authorName[0]}
                                        </AvatarFallback>
                                    </Avatar>
                                </div>
                                <CardDescription className="line-clamp-2 mt-2">
                                    {project.description}
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="flex-1 space-y-5">
                                <div className="flex flex-wrap gap-2">
                                    {project.tags.map(tag => (
                                        <Badge key={tag} variant="secondary" className="px-2.5 py-0.5 text-[10px] font-medium">
                                            {tag}
                                        </Badge>
                                    ))}
                                </div>

                                <div className="space-y-2">
                                    <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                                        <Briefcase className="h-3 w-3" />
                                        Looking for
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        {project.lookingFor.map(role => (
                                            <div key={role} className="flex items-center gap-1.5 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 text-xs px-2.5 py-1.5 rounded-md border border-indigo-500/20">
                                                <Users className="h-3 w-3 opacity-70" />
                                                {role}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </CardContent>
                            <CardFooter className="pt-3 pb-4 border-t bg-muted/10 flex justify-between items-center">
                                <div className="flex gap-1">
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className={`h-8 gap-1.5 ${project.hasLiked ? 'text-pink-500 hover:text-pink-600' : 'text-muted-foreground'}`}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            toggleProjectLike(project.id);
                                        }}
                                    >
                                        <ThumbsUp className={`h-3.5 w-3.5 ${project.hasLiked ? 'fill-current' : ''}`} />
                                        {project.likes}
                                    </Button>
                                </div>

                                <Button
                                    size="sm"
                                    className={`gap-2 transition-all ${project.spotsLeft === 0 ? 'opacity-50' : 'hover:scale-105'}`}
                                    disabled={project.spotsLeft === 0}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        joinProject(project.id);
                                    }}
                                >
                                    {project.spotsLeft > 0 ? (
                                        <>
                                            <Sparkles className="h-3.5 w-3.5" />
                                            Join Squad ({project.spotsLeft})
                                        </>
                                    ) : (
                                        <>
                                            <CheckCircle2 className="h-3.5 w-3.5" />
                                            Full
                                        </>
                                    )}
                                </Button>
                            </CardFooter>
                        </Card>
                    ))
                )}
            </div>
        </div>
    );
}
