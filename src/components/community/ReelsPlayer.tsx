import { useState, useEffect, useRef } from 'react';
import { ImmersiveReelViewer } from './ImmersiveReelViewer';
import { useCommunityStore } from '@/store/useCommunityStore';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Heart, Share2, PlayCircle, Upload, Film, Link as LinkIcon, Users, Rocket } from 'lucide-react';

export function ReelsPlayer() {
    const { reels, addReel, projects, groups, joinProject, joinGroup, fetchReels, isLoading } = useCommunityStore();
    const [isUploadOpen, setIsUploadOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [activeReelIndex, setActiveReelIndex] = useState<number | null>(null);
    const createdObjectUrlsRef = useRef<string[]>([]);

    // Handle initial fetch
    useEffect(() => {
        if (reels.length === 0) {
            fetchReels("coding tips");
        }
    }, []);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        if (searchQuery.trim()) {
            fetchReels(searchQuery);
            setActiveReelIndex(null); // Close viewer if open
        }
    };

    // Upload State
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [videoFile, setVideoFile] = useState<File | null>(null);
    const [linkType, setLinkType] = useState<"none" | "project" | "group">("none");
    const [selectedLinkId, setSelectedLinkId] = useState<string>("");

    const handleUpload = () => {
        if (!title || !videoFile) return;

        // Create a local blob URL for the video
        const videoUrl = URL.createObjectURL(videoFile);
        createdObjectUrlsRef.current.push(videoUrl);

        addReel({
            title,
            description,
            videoUrl,
            authorName: "You", // Mock user
            tags: ["Learning", "Community"],
            linkedProjectId: linkType === 'project' ? selectedLinkId : undefined,
            linkedGroupId: linkType === 'group' ? selectedLinkId : undefined
        });

        setIsUploadOpen(false);
        resetForm();
    };

    const resetForm = () => {
        setTitle("");
        setDescription("");
        setVideoFile(null);
        setLinkType("none");
        setSelectedLinkId("");
    };

    const handleJoinLink = (reel: any) => {
        if (reel.linkedProjectId) {
            joinProject(reel.linkedProjectId);
            alert("Joined Project! You've shown interest in this project.");
        } else if (reel.linkedGroupId) {
            joinGroup(reel.linkedGroupId);
            alert("Joined Group! You are now a member of this study group.");
        }
    };

    useEffect(() => {
        return () => {
            createdObjectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
            createdObjectUrlsRef.current = [];
        };
    }, []);

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex flex-col md:flex-row justify-between items-end md:items-center gap-4 bg-slate-900 p-6 rounded-xl border border-slate-800">
                <div className="flex-1 w-full md:w-auto">
                    <h2 className="text-2xl font-bold mb-2 flex items-center gap-2 text-white">
                        <Film className="h-6 w-6 text-pink-500" />
                        Learning Reels
                    </h2>
                    <p className="text-slate-400 mb-4">Share your knowledge in 60 seconds or less.</p>

                    {/* Search Bar */}
                    <form onSubmit={handleSearch} className="flex gap-2 max-w-md">
                        <Input
                            placeholder="Search reels (e.g. 'python tricks', 'cooking')..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="bg-slate-950 border-slate-800 text-slate-200 focus:border-pink-500 focus:ring-pink-500"
                        />
                        <Button type="submit" variant="secondary" disabled={isLoading}>
                            {isLoading ? <Rocket className="h-4 w-4 animate-spin" /> : "Search"}
                        </Button>
                    </form>
                </div>
                <Dialog open={isUploadOpen} onOpenChange={setIsUploadOpen}>
                    <DialogTrigger asChild>
                        <Button className="gap-2 bg-gradient-to-r from-pink-600 to-orange-600 hover:from-pink-700 hover:to-orange-700 border-0 shrink-0">
                            <Upload className="h-4 w-4" /> Upload Reel
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[500px] bg-slate-900 border-slate-800 text-slate-200">
                        <DialogHeader>
                            <DialogTitle className="text-white">Upload Learning Reel</DialogTitle>
                            <DialogDescription className="text-slate-400">
                                Share a quick tip, code snippet, or explanation.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="grid gap-4 py-4">
                            <div className="grid gap-2">
                                <Label htmlFor="title" className="text-slate-300">Title</Label>
                                <Input id="title" value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. React Hooks in 30s" className="bg-slate-950 border-slate-800 text-slate-200" />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="desc" className="text-slate-300">Description</Label>
                                <Textarea id="desc" value={description} onChange={e => setDescription(e.target.value)} placeholder="Briefly describe your reel..." className="bg-slate-950 border-slate-800 text-slate-200" />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="video" className="text-slate-300">Video File</Label>
                                <Input
                                    id="video"
                                    type="file"
                                    accept="video/*"
                                    onChange={e => setVideoFile(e.target.files?.[0] || null)}
                                    className="bg-slate-950 border-slate-800 text-slate-200"
                                />
                            </div>

                            {/* Link to Community Feature */}
                            <div className="grid gap-2 border-t border-slate-800 pt-4">
                                <Label className="flex items-center gap-2 text-slate-300">
                                    <LinkIcon className="h-4 w-4" /> Link to Community (Optional)
                                </Label>
                                <div className="flex gap-2">
                                    <Select value={linkType} onValueChange={(v: any) => setLinkType(v)}>
                                        <SelectTrigger className="w-[140px] bg-slate-950 border-slate-800 text-slate-200">
                                            <SelectValue placeholder="Type" />
                                        </SelectTrigger>
                                        <SelectContent className="bg-slate-900 border-slate-800 text-slate-200">
                                            <SelectItem value="none">None</SelectItem>
                                            <SelectItem value="project">Project Idea</SelectItem>
                                            <SelectItem value="group">Study Group</SelectItem>
                                        </SelectContent>
                                    </Select>

                                    {linkType !== 'none' && (
                                        <Select value={selectedLinkId} onValueChange={setSelectedLinkId}>
                                            <SelectTrigger className="flex-1 bg-slate-950 border-slate-800 text-slate-200">
                                                <SelectValue placeholder={linkType === 'project' ? 'Select Project' : 'Select Group'} />
                                            </SelectTrigger>
                                                <SelectContent className="bg-slate-900 border-slate-800 text-slate-200">
                                                {linkType === 'project' ? (
                                                    projects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)
                                                ) : (
                                                    groups.map(g => <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>)
                                                )}
                                            </SelectContent>
                                        </Select>
                                    )}
                                </div>
                                <p className="text-[10px] text-slate-500">
                                    Viewers can join this {linkType === 'project' ? 'Project' : 'Group'} directly from your reel.
                                </p>
                            </div>
                        </div>
                        <DialogFooter>
                            <Button onClick={handleUpload} disabled={!title || !videoFile}>Upload Reel</Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>

            {/* Immersive Scrollable Viewer Overlay */}
            {activeReelIndex !== null && (
                <ImmersiveReelViewer
                    reels={reels}
                    initialIndex={activeReelIndex}
                    onClose={() => setActiveReelIndex(null)}
                />
            )}

            {isLoading && reels.length === 0 ? (
                <div className="flex justify-center py-20">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-pink-500" />
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {reels.map((reel, index) => {
                        const linkedProject = projects.find(p => p.id === reel.linkedProjectId);
                        const linkedGroup = groups.find(g => g.id === reel.linkedGroupId);
                        const hasLink = linkedProject || linkedGroup;

                        return (
                            <Card
                                key={reel.id}
                                className="relative aspect-[9/16] bg-black rounded-2xl overflow-hidden group shadow-xl hover:shadow-2xl transition-all border-0 ring-1 ring-white/10 cursor-pointer"
                                onClick={() => setActiveReelIndex(index)}
                            >
                                {/* Optimized Media Layer: Show Thumbnail instead of heavy Video/Iframe in grid */}
                                <div className="w-full h-full relative">
                                    <img
                                        src={reel.thumbnailUrl || `https://img.youtube.com/vi/${reel.videoUrl.includes('v=') ? reel.videoUrl.split('v=')[1].split('&')[0] : reel.videoUrl.split('/').pop()?.split('?')[0]}/maxresdefault.jpg`}
                                        className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity"
                                        alt={reel.title}
                                        onError={(e) => {
                                            const target = e.target as HTMLImageElement;
                                            if (!target.src.includes('mqdefault')) {
                                                target.src = `https://img.youtube.com/vi/${reel.videoUrl.includes('v=') ? reel.videoUrl.split('v=')[1].split('&')[0] : reel.videoUrl.split('/').pop()?.split('?')[0]}/mqdefault.jpg`;
                                            }
                                        }}
                                    />
                                    {/* Play Overlay */}
                                    <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-transparent transition-colors">
                                        <PlayCircle className="h-12 w-12 text-white/70 group-hover:text-white group-hover:scale-110 transition-all drop-shadow-xl" />
                                    </div>
                                </div>

                                {/* Linked Content Badge */}
                                {hasLink && (
                                    <div className="absolute top-4 left-4 right-4 z-20">
                                        <div
                                            className="bg-black/60 backdrop-blur-md border border-white/10 rounded-lg p-2 flex items-center justify-between gap-2 cursor-pointer hover:bg-black/80 transition-colors"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleJoinLink(reel);
                                            }}
                                        >
                                            <div className="flex items-center gap-2 min-w-0">
                                                {linkedProject ? <Rocket className="h-4 w-4 text-orange-400" /> : <Users className="h-4 w-4 text-blue-400" />}
                                                <div className="flex flex-col min-w-0">
                                                    <span className="text-[10px] text-white/70 uppercase font-bold tracking-wider leading-none">
                                                        {linkedProject ? 'Linked Project' : 'Linked Group'}
                                                    </span>
                                                    <span className="text-xs text-white font-semibold truncate leading-tight">
                                                        {linkedProject?.name || linkedGroup?.name}
                                                    </span>
                                                </div>
                                            </div>
                                            <Button size="sm" variant="secondary" className="h-6 text-[10px] px-2 rounded-full">
                                                Join
                                            </Button>
                                        </div>
                                    </div>
                                )}

                                {/* Overlay Controls */}
                                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent flex flex-col justify-end p-6 select-none pointer-events-none">
                                    <h3 className="text-white font-bold text-lg leading-tight mb-1">{reel.title}</h3>
                                    <div className="flex items-center gap-2 mb-3">
                                        <div className="h-6 w-6 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center text-[10px] text-white font-bold">
                                            {reel.authorName[0]}
                                        </div>
                                        <span className="text-white/80 text-sm font-medium">{reel.authorName}</span>
                                    </div>
                                    <p className="text-white/60 text-xs line-clamp-2 mb-4">{reel.description}</p>

                                    <div className="flex items-center justify-between pointer-events-auto">
                                        <Button size="sm" variant="ghost" className="text-white hover:bg-white/20 hover:text-white gap-2 p-0 h-auto">
                                            <Heart className="h-6 w-6" />
                                            <span className="text-xs">{reel.likes}</span>
                                        </Button>
                                        <Button size="sm" variant="ghost" className="text-white hover:bg-white/20 hover:text-white gap-2 p-0 h-auto">
                                            <Share2 className="h-6 w-6" />
                                        </Button>
                                    </div>
                                </div>

                                {/* Play Button Overlay */}
                                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                                    <PlayCircle className="h-16 w-16 text-white/50 drop-shadow-2xl" />
                                </div>
                            </Card>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
