import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { useIsMobile } from '@/hooks/useIsMobile';

export function ProjectFinder() {
    const { projects, toggleProjectLike, joinProject, addProject, setActiveGroup, setActiveGroupTab } = useCommunityStore();
    const navigate = useNavigate();
    const isMobile = useIsMobile();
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
        if (!p) return false;
        const name = p.name || "";
        const tags = p.tags || [];
        const lookingFor = p.lookingFor || [];

        const matchesSearch = name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));

        const matchesRole = roleFilter === "all" || lookingFor.some(r => r.toLowerCase().includes(roleFilter.toLowerCase()));

        // Tab Filter
        if (activeTab === 'my_squads') {
            return matchesSearch && (p.hasLiked || p.id === 'g1');
        }

        return matchesSearch && matchesRole;
    });

    const handleCreate = () => {
        if (!newTitle || !newDesc) return;

        addProject({
            name: newTitle,
            description: newDesc,
            type: 'project',
            authorName: "You", // In real app, get from Auth
            tags: newTags.split(',').map(t => t.trim()).filter(Boolean),
            lookingFor: newRoles.split(',').map(r => r.trim()).filter(Boolean),
            spotsLeft: 3, // Default
            topic: 'General'
        } as any);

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
                <div className="flex flex-col md:flex-row gap-4 justify-between items-end md:items-center bg-slate-900 p-6 rounded-2xl border border-slate-800">
                    <div className="space-y-1">
                        <h2 className="text-2xl font-bold flex items-center gap-2 text-white">
                            <Rocket className="h-6 w-6 text-indigo-400" />
                            Find Your Squad
                        </h2>
                        <p className="text-slate-400 text-sm"> Collaborate on real projects to build your portfolio.</p>
                    </div>

                    <div className="flex w-full md:w-auto gap-3">
                        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                            <DialogTrigger asChild>
                                <Button className="gap-2 shadow-lg hover:scale-105 transition-all bg-indigo-600 hover:bg-indigo-700 text-white">
                                    <Plus className="h-4 w-4" /> Post Idea
                                </Button>
                            </DialogTrigger>
                            <DialogContent className="sm:max-w-[500px] bg-slate-900 border-slate-800 text-slate-200">
                                <DialogHeader>
                                    <DialogTitle className="text-white">Post a Project Idea</DialogTitle>
                                    <DialogDescription className="text-slate-400">
                                        Describe what you want to build and who you need.
                                    </DialogDescription>
                                </DialogHeader>
                                <div className="grid gap-4 py-4">
                                    <div className="grid gap-2">
                                        <label className="text-sm font-medium text-slate-300">Project Title</label>
                                        <Input placeholder="e.g. AI Travel Planner" value={newTitle} onChange={e => setNewTitle(e.target.value)} className="bg-slate-950 border-slate-800 text-slate-200 placeholder:text-slate-600" />
                                    </div>
                                    <div className="grid gap-2">
                                        <label className="text-sm font-medium text-slate-300">Description</label>
                                        <Textarea placeholder="What are you building?" value={newDesc} onChange={e => setNewDesc(e.target.value)} className="bg-slate-950 border-slate-800 text-slate-200 placeholder:text-slate-600" />
                                    </div>
                                    <div className="grid gap-2">
                                        <label className="text-sm font-medium text-slate-300">Tags (comma separated)</label>
                                        <Input placeholder="React, Node, AI..." value={newTags} onChange={e => setNewTags(e.target.value)} className="bg-slate-950 border-slate-800 text-slate-200 placeholder:text-slate-600" />
                                    </div>
                                    <div className="grid gap-2">
                                        <label className="text-sm font-medium text-slate-300">Looking For (comma separated)</label>
                                        <Input placeholder="Frontend Dev, Designer..." value={newRoles} onChange={e => setNewRoles(e.target.value)} className="bg-slate-950 border-slate-800 text-slate-200 placeholder:text-slate-600" />
                                    </div>
                                </div>
                                <DialogFooter>
                                    <Button onClick={handleCreate} className="bg-indigo-600 hover:bg-indigo-700 text-white">Post Project</Button>
                                </DialogFooter>
                            </DialogContent>
                        </Dialog>
                    </div>
                </div>

                {/* Filters & Tabs */}
                <div className="flex flex-col md:flex-row gap-4 md:items-center justify-between">
                    <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full md:w-auto">
                        <TabsList className="bg-slate-900 border border-slate-800">
                            <TabsTrigger value="all" className="data-[state=active]:bg-slate-800 data-[state=active]:text-white text-slate-400">All Projects</TabsTrigger>
                            <TabsTrigger value="my_squads" className="data-[state=active]:bg-slate-800 data-[state=active]:text-white text-slate-400">My Squads</TabsTrigger>
                            <TabsTrigger value="recommended" className="data-[state=active]:bg-slate-800 data-[state=active]:text-white text-slate-400">Recommended</TabsTrigger>
                        </TabsList>
                    </Tabs>

                    <div className="flex gap-2 items-center flex-1 md:flex-none">
                        <div className="relative flex-1 md:w-64">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
                            <Input
                                placeholder="Search projects by tech..."
                                className="pl-9 h-10 bg-slate-900 border-slate-800 text-slate-200 placeholder:text-slate-600 focus:border-indigo-500"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>
                        <Select value={roleFilter} onValueChange={setRoleFilter}>
                            <SelectTrigger className="w-[140px] h-10 bg-slate-900 border-slate-800 text-slate-200">
                                <Filter className="mr-2 h-4 w-4 text-slate-400" />
                                <SelectValue placeholder="Role" />
                            </SelectTrigger>
                            <SelectContent className="bg-slate-900 border-slate-800 text-slate-200">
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
                    <div className="col-span-full py-12 text-center text-slate-400 border-2 border-dashed border-slate-800 rounded-xl bg-slate-900/50">
                        <Rocket className="h-12 w-12 mx-auto mb-4 opacity-50" />
                        <p>No squads found matching your filters.</p>
                        <Button variant="link" onClick={() => { setSearchQuery(""); setRoleFilter("all"); setActiveTab("all") }} className="text-indigo-400">Clear filters</Button>
                    </div>
                ) : (
                    filteredProjects.map(project => (
                        <Card
                            key={project.id}
                            className="flex flex-col hover:border-indigo-500/50 transition-all duration-300 bg-slate-900 border-slate-800 backdrop-blur-sm cursor-pointer group/card hover:shadow-lg hover:shadow-indigo-500/10"
                            onClick={() => {
                                navigate(`/squad/${project.id}`);
                            }}
                        >
                            <CardHeader className="pb-3">
                                <div className="flex justify-between items-start">
                                    <div>
                                        <div className="flex items-center gap-2 mb-2">
                                            <Badge variant="outline" className="text-xs font-normal border-indigo-500/20 text-indigo-400 bg-indigo-500/10">
                                                {project.timestamp ? formatDistanceToNow(project.timestamp, { addSuffix: true }) : 'Recently'}
                                            </Badge>
                                            {project.spotsLeft === 0 && (
                                                <Badge variant="secondary" className="bg-red-950/30 text-red-400 border-red-500/20">Full</Badge>
                                            )}
                                        </div>
                                        <CardTitle className="text-xl text-slate-200 group-hover/card:text-indigo-400 transition-colors">{project.name}</CardTitle>
                                    </div>
                                    <Avatar className="h-8 w-8 ring-2 ring-slate-800">
                                        <AvatarFallback className="bg-gradient-to-br from-indigo-500 to-purple-500 text-white text-xs">
                                            {project.authorName?.[0] || 'P'}
                                        </AvatarFallback>
                                    </Avatar>
                                </div>
                                <CardDescription className="line-clamp-2 mt-2 text-slate-400">
                                    {project.description}
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="flex-1 space-y-5">
                                <div className="flex flex-wrap gap-2">
                                    {(project.tags || []).map(tag => (
                                        <Badge key={tag} variant="secondary" className="px-2.5 py-0.5 text-[10px] font-medium bg-slate-800 text-slate-300 hover:bg-slate-700">
                                            {tag}
                                        </Badge>
                                    ))}
                                </div>

                                <div className="space-y-2">
                                    <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                                        <Briefcase className="h-3 w-3" />
                                        Looking for
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        {(project.lookingFor || []).map(role => (
                                            <div key={role} className="flex items-center gap-1.5 bg-indigo-950/30 text-indigo-400 text-xs px-2.5 py-1.5 rounded-md border border-indigo-500/20">
                                                <Users className="h-3 w-3 opacity-70" />
                                                {role}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </CardContent>
                            <CardFooter className="pt-3 pb-4 border-t border-slate-800 bg-slate-950/30 flex justify-between items-center">
                                <div className="flex gap-1">
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className={`h-8 gap-1.5 ${project.hasLiked ? 'text-pink-400 hover:text-pink-300' : 'text-slate-500 hover:text-slate-300'}`}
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
                                    className={`gap-2 transition-all ${project.spotsLeft === 0 ? 'opacity-50 bg-slate-800 text-slate-400 hover:bg-slate-800' : 'hover:scale-105 bg-indigo-600 hover:bg-indigo-700 text-white'}`}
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
        </div >
    );
}
