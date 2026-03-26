import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
// import { RoomAnalysisPanel } from './RoomAnalysisPanel';
import { useCommunityStore } from '@/store/useCommunityStore';
import type { Group, ProjectIdea, ProjectFile } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Send, Video, ArrowLeft, Hash, StickyNote, PlayCircle, Plus, Code2, ChevronRight, Phone, CheckCircle2, Clock, Mic, MicOff, Monitor, Users, VideoOff, Sparkles, Rocket } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { useAppStore } from '@/store/useAppStore';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { useIsMobile } from '@/hooks/useIsMobile';
import { analyzeSquadMomentum, type MomentumSignal } from '@/lib/communityForensics';
// Imports fixed above




export function GroupChatView() {
    const navigate = useNavigate();
    const {
        activeGroupId,
        groups,
        projects,
        groupMessages,
        sendGroupMessage,
        activeGroupTab,
        setActiveGroupTab,
        isLiveStudioOpen,
        addRepoFile,
        addTask,
        updateTaskStatus,
        setActiveGroup
    } = useCommunityStore();

    // Sync local state with global store
    useEffect(() => {
        if (isLiveStudioOpen) {
            setIsLiveRoomActive(true);
        }
    }, [isLiveStudioOpen]);
    const { user } = useAppStore();
    const isMobile = useIsMobile();
    const [inputValue, setInputValue] = useState("");
    const [leftPanelWidth, setLeftPanelWidth] = useState(isMobile ? 100 : 70);
    const [isAnalysisOpen, setIsAnalysisOpen] = useState(false);
    const [isCommitDialogOpen, setIsCommitDialogOpen] = useState(false);
    const [commitMessage, setCommitMessage] = useState("");
    const [pendingFile, setPendingFile] = useState<ProjectFile | null>(null);
    const scrollRef = useRef<HTMLDivElement>(null);

    // Dialog States
    const [isNoteOpen, setIsNoteOpen] = useState(false);
    const [noteTitle, setNoteTitle] = useState("");
    const [noteContent, setNoteContent] = useState("");

    const [isVideoOpen, setIsVideoOpen] = useState(false);
    const [videoUrl, setVideoUrl] = useState("");
    const [videoDesc, setVideoDesc] = useState("");

    // Live Room State
    const [isLiveRoomActive, setIsLiveRoomActive] = useState(false);
    const [localStream, setLocalStream] = useState<MediaStream | null>(null);
    const [isMuted, setIsMuted] = useState(false);
    const [isVideoOff, setIsVideoOff] = useState(false);
    const [isScreenSharing, setIsScreenSharing] = useState(false);

    useEffect(() => {
        if (isLiveRoomActive) {
            // Start Camera
            navigator.mediaDevices.getUserMedia({ video: true, audio: true })
                .then(stream => {
                    setLocalStream(stream);
                    setIsVideoOff(false);
                    setIsMuted(false);
                })
                .catch(err => console.error("Error accessing media devices:", err));
        } else {
            // Stop Camera
            if (localStream) {
                localStream.getTracks().forEach(track => track.stop());
                setLocalStream(null);
                setIsScreenSharing(false);
            }
        }
    }, [isLiveRoomActive]);

    const toggleMute = () => {
        if (localStream) {
            localStream.getAudioTracks().forEach(track => track.enabled = !isMuted);
            setIsMuted(!isMuted);
        }
    };

    const toggleVideo = () => {
        if (localStream) {
            localStream.getVideoTracks().forEach(track => track.enabled = !isVideoOff);
            setIsVideoOff(!isVideoOff);
        }
    };

    const toggleScreenShare = async () => {
        if (isScreenSharing) {
            // Stop screen share and revert to camera
            if (localStream) {
                localStream.getTracks().forEach(t => t.stop());
            }
            const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
            setLocalStream(stream);
            setIsScreenSharing(false);
            setIsVideoOff(false);
        } else {
            try {
                const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
                if (localStream) {
                    localStream.getTracks().forEach(t => t.stop());
                }
                setLocalStream(stream);
                setIsScreenSharing(true);

                // Handle user stopping share from browser UI
                stream.getVideoTracks()[0].onended = () => {
                    toggleScreenShare(); // Revert logic
                };
            } catch (err) {
                console.error("Error sharing screen:", err);
            }
        }
    };

    // Derived State from Store
    const group = groups.find(g => g.id === activeGroupId);
    const project = projects.find(p => p.id === activeGroupId);
    const viewEntity = group || project;
    const isProject = !!project;

    // Project Room State
    const [projectTab, setProjectTab] = useState<"board" | "repo">("board");
    // Use store tasks/files or default mocks if undefined (e.g. older data)
    const tasks = viewEntity?.tasks || [];
    const repoFiles = viewEntity?.files || [];

    const [newTaskTitle, setNewTaskTitle] = useState("");
    const [isTaskDialogOpen, setIsTaskDialogOpen] = useState(false);

    // Repository State
    const [selectedRepoFile, setSelectedRepoFile] = useState<any | null>(null);
    useEffect(() => {
        // Auto select first file if none selected
        if (!selectedRepoFile && repoFiles.length > 0) {
            setSelectedRepoFile(repoFiles[0]);
        }
    }, [repoFiles, selectedRepoFile]);

    const [isNewFileDialogOpen, setIsNewFileDialogOpen] = useState(false);
    const [newFileName, setNewFileName] = useState("");
    const [newFileContent, setNewFileContent] = useState("");

    const handleCreateFile = () => {
        if (!newFileName.trim() || !activeGroupId) return;
        const newFile = {
            name: newFileName,
            language: 'typescript', // simplistic detection could go here
            content: newFileContent,
            type: 'file' as const,
            updatedAt: new Date()
        };
        addRepoFile(activeGroupId, newFile);
        setNewFileName("");
        setNewFileContent("");
        setIsNewFileDialogOpen(false);
        setSelectedRepoFile(newFile);
    };

    // Removed redundant entity getters since we lifted them up for tasks/files access

    const messages = activeGroupId ? (groupMessages[activeGroupId] || []) : [];

    // Filter resources
    const notes = messages.filter(m => m.type === 'note');
    const videos = messages.filter(m => m.type === 'video');

    useEffect(() => {
        if (scrollRef.current && activeGroupTab === "chat") {
            scrollRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages, activeGroupTab]);

    // Safety: Redirect if user is in project tab but it's not a project
    useEffect(() => {
        if (!isProject && activeGroupTab === 'project') {
            setActiveGroupTab('chat');
        }
    }, [isProject, activeGroupTab, setActiveGroupTab]);



    const getName = (entity: any) => {
        return entity.name || entity.title;
    };

    const triggerHaptic = async (style: ImpactStyle = ImpactStyle.Light) => {
        try {
            await Haptics.impact({ style });
        } catch (e) {
            // Fallback for non-capacitor environments
        }
    };

    const handleSend = (type: 'text' | 'note' | 'video' = 'text', content?: string) => {
        if (!activeGroupId) return;

        const finalContent = content || inputValue;
        if (!finalContent.trim()) return;

        sendGroupMessage(activeGroupId, {
            content: finalContent,
            type: type
        });

        triggerHaptic(ImpactStyle.Medium);
        if (!content) setInputValue("");
    };

    const handleCreateNote = () => {
        if (!noteTitle || !noteContent) return;
        handleSend('note', `**${noteTitle}**\n\n${noteContent}`);
        setIsNoteOpen(false);
        setNoteTitle("");
        setNoteContent("");
    };

    const handleShareVideo = () => {
        if (!videoUrl) return;
        handleSend('video', `${videoDesc ? videoDesc + '\n' : ''}${videoUrl}`);
        setIsVideoOpen(false);
        setVideoUrl("");
        setVideoDesc("");
    };

    const handleAddTask = (status: string, titleOverride?: string) => {
        const finalTitle = titleOverride || newTaskTitle;
        if (!finalTitle.trim() || !activeGroupId) return;
        const newTask = {
            id: 't' + Date.now(),
            title: finalTitle,
            status,
            assignee: user?.displayName || 'You',
            priority: 'Medium',
            due: 'Next Sprint'
        };
        addTask(activeGroupId, newTask);

        if (!titleOverride) {
            setNewTaskTitle("");
            setIsTaskDialogOpen(false);
        }
    };

    const moveTask = (taskId: string, newStatus: string) => {
        if (!activeGroupId) return;
        updateTaskStatus(activeGroupId, taskId, newStatus);
    };

    const handleCommit = () => {
        if (!commitMessage.trim() || !activeGroupId) return;

        // Add mock file to repo
        addRepoFile(activeGroupId, {
            name: commitMessage.split(' ').slice(0, 3).join('_').toLowerCase() + '.ts',
            type: 'file',
            content: `// Commit: ${commitMessage}\n// Updated at ${new Date().toLocaleString()}\n\nexport const main = () => { console.log("New change committed!"); };`,
            timestamp: Date.now()
        });

        // Add a message about the commit
        sendGroupMessage(activeGroupId, {
            content: `🚀 committed new changes: "${commitMessage}"`,
            type: 'text'
        });

        triggerHaptic(ImpactStyle.Heavy);
        setIsCommitDialogOpen(false);
        setCommitMessage("");
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend('text');
        }
    };

    // Resizable Layout State
    const [isDragging, setIsDragging] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    const handleMouseDown = (e: React.MouseEvent) => {
        e.preventDefault();
        setIsDragging(true);
        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);
    };

    const handleMouseMove = (e: MouseEvent) => {
        if (containerRef.current) {
            const containerRect = containerRef.current.getBoundingClientRect();
            const newWidth = ((e.clientX - containerRect.left) / containerRect.width) * 100;
            // Limit width between 30% and 80%
            if (newWidth >= 30 && newWidth <= 80) {
                setLeftPanelWidth(newWidth);
            }
        }
    };

    const handleMouseUp = () => {
        setIsDragging(false);
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
    };

    if (!viewEntity) return null;

    return (
        <>
            <div className="flex flex-col h-full bg-[#020617] border-x border-slate-800 relative transition-all duration-500">
                {/* Decorative Background Elements */}
                <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-purple-500/10 rounded-full blur-3xl pointer-events-none -z-10" />
                <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-blue-500/10 rounded-full blur-3xl pointer-events-none -z-10" />

                {/* Top Bar with Navigation & Tabs */}
                <div className="flex flex-col border-b border-slate-800 bg-[#020617] z-20">
                    <div className="flex items-center justify-between p-4 pb-2">
                        <div className="flex items-center gap-4">
                            <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-white" onClick={() => {
                                setActiveGroup(null);
                                navigate('/global-corner');
                            }}>
                                <ArrowLeft className="h-4 w-4 mr-2" /> Back to Nexus Hub
                            </Button>
                            <div>
                                <h2 className="font-bold text-lg text-white flex items-center gap-2">
                                    <span className="bg-primary/20 p-1.5 rounded-lg text-primary"><Hash className="h-4 w-4" /></span>
                                    {getName(viewEntity)}
                                </h2>
                            </div>
                        </div>

                        <div className="flex items-center gap-2">
                            {viewEntity && (
                                <div className="hidden sm:flex items-center gap-2 mr-2 bg-slate-900 px-3 py-1 rounded-full border border-white/5">
                                    <Sparkles className="h-3 w-3 text-indigo-400" />
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">
                                        {analyzeSquadMomentum(messages, tasks).label}
                                    </span>
                                </div>
                            )}

                            <Button
                                variant={isLiveRoomActive ? "destructive" : "outline"}
                                size="sm"
                                className={`gap-2 ${isLiveRoomActive ? 'animate-pulse' : 'bg-green-500/10 text-green-500 border-green-500/20 hover:bg-green-500/20'}`}
                                onClick={() => {
                                    setIsLiveRoomActive(!isLiveRoomActive);
                                    triggerHaptic(ImpactStyle.Heavy);
                                }}
                            >
                                {isLiveRoomActive ? <Phone className="h-4 w-4" /> : <Video className="h-4 w-4" />}
                                {isLiveRoomActive ? "Leave" : (isMobile ? "Live" : "Join Live Room")}
                            </Button>

                            <Button
                                variant={isAnalysisOpen ? "default" : "ghost"}
                                size="sm"
                                className={`gap-2 ${isAnalysisOpen ? 'bg-indigo-600 hover:bg-indigo-700 text-white' : 'text-indigo-400 hover:bg-indigo-500/10'}`}
                                onClick={() => {
                                    setIsAnalysisOpen(!isAnalysisOpen);
                                    triggerHaptic();
                                }}
                                title="Toggle AI Analyst"
                            >
                                <Sparkles className="h-4 w-4" />
                                <span className="hidden md:inline">AI Analyst</span>
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Main Layout Container - Flex Row if Live Room is Active */}
                <div ref={containerRef} className={`flex flex-1 overflow-hidden relative ${isLiveRoomActive ? (isMobile ? 'flex-col' : 'flex-row') : 'flex-col'}`}>

                    {/* LEFT/MAIN PANEL (Content) */}
                    <div
                        className={`flex flex-col relative transition-all duration-300 ${isLiveRoomActive ? (isMobile ? 'h-[60%] border-t border-white/10' : 'border-r border-white/10') : 'w-full h-full'}`}
                        style={isLiveRoomActive && !isMobile ? { width: `${leftPanelWidth}%` } : undefined}
                    >

                        {/* Tabs Navigation (Only shown here if not in Live Room or if we want tabs above content) */}
                        <div className="px-4 py-2 border-b border-slate-800 bg-[#020617] z-10">
                            <Tabs value={activeGroupTab} onValueChange={setActiveGroupTab} className="w-full">
                                <TabsList className="bg-slate-900 border border-slate-800">
                                    <TabsTrigger value="chat">Chat</TabsTrigger>
                                    <TabsTrigger value="resources">Resources ({notes.length + videos.length})</TabsTrigger>

                                    {isProject && (
                                        <TabsTrigger value="project" className="data-[state=active]:bg-green-600 data-[state=active]:text-white">
                                            <Code2 className="h-3 w-3 mr-2" /> Project Room
                                        </TabsTrigger>
                                    )}
                                </TabsList>
                            </Tabs>
                        </div>

                        <div className="flex-1 overflow-hidden relative">
                            {/* CHAT TAB */}
                            {activeGroupTab === "chat" && (
                                <div className="absolute inset-0 flex flex-col">
                                    <ScrollArea className="flex-1 p-6">
                                        <div className="space-y-6 max-w-4xl mx-auto">
                                            {messages.length === 0 ? (
                                                <div className="text-center py-20 animate-in zoom-in-95 duration-500">
                                                    <div className="bg-gradient-to-br from-indigo-500/20 to-purple-500/20 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6 ring-1 ring-white/10">
                                                        <Hash className="h-10 w-10 text-indigo-400" />
                                                    </div>
                                                    <h3 className="text-xl font-bold text-white mb-2">Welcome to {getName(viewEntity)}!</h3>
                                                    <p className="text-muted-foreground text-sm max-w-sm mx-auto">
                                                        This is the start of your legendary squad chat. Share ideas, code, and resources here.
                                                    </p>
                                                </div>
                                            ) : (
                                                messages.map((msg, index) => {
                                                    const isMe = msg.userId === 'current-user';
                                                    const sameUser = index > 0 && messages[index - 1].userId === msg.userId;

                                                    return (
                                                        <div
                                                            key={msg.id}
                                                            className={`flex gap-4 ${isMe ? 'flex-row-reverse' : ''} group ${sameUser ? 'mt-1' : 'mt-6'}`}
                                                        >
                                                            {!sameUser ? (
                                                                <Avatar className={`h-10 w-10 shadow-lg ring-2 ring-white/5 ${isMe ? 'ring-primary/50' : ''}`}>
                                                                    <AvatarFallback className={isMe ? 'bg-gradient-to-br from-indigo-600 to-blue-600 text-white font-bold' : 'bg-slate-700 text-slate-300 font-semibold'}>
                                                                        {msg.userName[0]}
                                                                    </AvatarFallback>
                                                                </Avatar>
                                                            ) : <div className="w-10" />}

                                                            <div className={`flex flex-col max-w-[75%] lg:max-w-[60%] ${isMe ? 'items-end' : 'items-start'}`}>
                                                                {!sameUser && (
                                                                    <div className="flex items-center gap-2 mb-1 px-1">
                                                                        <span className="text-xs font-bold text-slate-300">{msg.userName}</span>
                                                                        <span className="text-[10px] text-muted-foreground">{formatDistanceToNow(msg.timestamp)} ago</span>
                                                                    </div>
                                                                )}

                                                                {/* Message Bubble */}
                                                                <div
                                                                    className={`px-4 py-3 text-sm shadow-md transition-shadow hover:shadow-lg ${isMe
                                                                        ? 'bg-gradient-to-br from-blue-600 to-indigo-600 text-white rounded-2xl rounded-tr-sm'
                                                                        : 'bg-white/10 backdrop-blur-sm border border-white/5 text-slate-200 rounded-2xl rounded-tl-sm'
                                                                        }`}
                                                                >
                                                                    {msg.type === 'note' && <StickyNote className="inline-block w-4 h-4 mr-2 opacity-70" />}
                                                                    {msg.type === 'video' && <PlayCircle className="inline-block w-4 h-4 mr-2 opacity-70" />}
                                                                    {msg.content}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    );
                                                })
                                            )}
                                            <div ref={scrollRef} />
                                        </div>
                                    </ScrollArea>
                                    {/* Composer */}
                                    <div className="p-4 bg-black/20 backdrop-blur-md border-t border-white/5 z-20 relative">
                                        <div className="max-w-4xl mx-auto flex items-end gap-3 bg-white/5 p-2 rounded-xl border border-white/5 focus-within:ring-1 focus-within:ring-primary/50 transition-all shadow-inner">
                                            <div className="flex gap-1 pb-1">
                                                <Button
                                                    variant="ghost" size="icon"
                                                    onClick={() => setIsVideoOpen(true)}
                                                    className="h-8 w-8 text-muted-foreground hover:text-blue-400 hover:bg-blue-500/10 rounded-lg transition-colors"
                                                    title="Share as Video"
                                                >
                                                    <Video className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost" size="icon"
                                                    onClick={() => setIsNoteOpen(true)}
                                                    className="h-8 w-8 text-muted-foreground hover:text-purple-400 hover:bg-purple-500/10 rounded-lg transition-colors"
                                                    title="Share as Note"
                                                >
                                                    <StickyNote className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost" size="icon"
                                                    onClick={() => setIsAnalysisOpen(true)}
                                                    className="h-8 w-8 text-muted-foreground hover:text-indigo-400 hover:bg-indigo-500/10 rounded-lg transition-colors"
                                                    title="Analyze Room (AI)"
                                                >
                                                    <Sparkles className="h-4 w-4" />
                                                </Button>
                                            </div>
                                            <Input
                                                value={inputValue}
                                                onChange={e => setInputValue(e.target.value)}
                                                onKeyDown={handleKeyDown}
                                                placeholder={`Message #${getName(viewEntity)}...`}
                                                className="bg-transparent border-none focus-visible:ring-0 text-white placeholder:text-muted-foreground/50 py-3 min-h-[44px]"
                                            />
                                            <Button
                                                onClick={() => handleSend('text')}
                                                disabled={!inputValue.trim()}
                                                size="icon"
                                                className={`shrink-0 rounded-lg transition-all duration-300 ${inputValue.trim() ? 'bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-900/20' : 'bg-white/5 text-muted-foreground'}`}
                                            >
                                                <Send className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            )}
                            {/* PROJECT BOARD & REPO TAB */}
                            {activeGroupTab === "project" && (
                                <div className="absolute inset-0 flex flex-col bg-[#020617] overflow-hidden">
                                    <div className="p-4 md:p-6 flex-none z-10 bg-[#020617]">
                                        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
                                            <div>
                                                <h3 className="text-2xl font-bold text-white flex items-center gap-2">
                                                    <Code2 className="h-6 w-6 text-blue-400" />
                                                    Project Room
                                                </h3>
                                                <p className="text-muted-foreground text-xs mt-1">Manage tasks and share code</p>
                                            </div>

                                            <div className="bg-slate-900 p-1 rounded-lg border border-slate-800 flex">
                                                <Button
                                                    size="sm"
                                                    variant={projectTab === 'board' ? 'secondary' : 'ghost'}
                                                    onClick={() => setProjectTab('board')}
                                                    className="text-xs"
                                                >
                                                    <CheckCircle2 className="h-3 w-3 mr-2" /> Squad Tasks
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant={projectTab === 'repo' ? 'secondary' : 'ghost'}
                                                    onClick={() => setProjectTab('repo')}
                                                    className="text-xs"
                                                >
                                                    <Code2 className="h-3 w-3 mr-2" /> Code Repo
                                                </Button>
                                            </div>

                                            {projectTab === 'board' ? (
                                                <Dialog open={isTaskDialogOpen} onOpenChange={setIsTaskDialogOpen}>
                                                    <DialogTrigger asChild>
                                                        <Button className="gap-2 bg-blue-600 hover:bg-blue-500 w-full md:w-auto"><Plus className="h-4 w-4" /> New Task</Button>
                                                    </DialogTrigger>
                                                    <DialogContent>
                                                        <DialogHeader>
                                                            <DialogTitle>Add New Task</DialogTitle>
                                                            <DialogDescription>Create a new task for your team to track.</DialogDescription>
                                                        </DialogHeader>
                                                        <div className="py-4">
                                                            <Label>Task Title</Label>
                                                            <Input
                                                                value={newTaskTitle}
                                                                onChange={e => setNewTaskTitle(e.target.value)}
                                                                placeholder="e.g. Implement Login Page"
                                                                className="mt-2"
                                                            />
                                                        </div>
                                                        <DialogFooter>
                                                            <Button onClick={() => handleAddTask('todo')} disabled={!newTaskTitle}>Add to To-Do</Button>
                                                        </DialogFooter>
                                                    </DialogContent>
                                                </Dialog>
                                            ) : (
                                                <div className="flex gap-2">
                                                    <Dialog open={isCommitDialogOpen} onOpenChange={setIsCommitDialogOpen}>
                                                        <DialogTrigger asChild>
                                                            <Button className="gap-2 bg-indigo-600 hover:bg-indigo-500" onClick={() => triggerHaptic()}>
                                                                <Rocket className="h-4 w-4" /> Commit
                                                            </Button>
                                                        </DialogTrigger>
                                                        <DialogContent>
                                                            <DialogHeader>
                                                                <DialogTitle>Commit Changes</DialogTitle>
                                                                <DialogDescription>Describe the changes you've made to the squad's repository.</DialogDescription>
                                                            </DialogHeader>
                                                            <div className="py-4 space-y-4">
                                                                <div>
                                                                    <Label>Commit Message</Label>
                                                                    <Input
                                                                        value={commitMessage}
                                                                        onChange={e => setCommitMessage(e.target.value)}
                                                                        placeholder="e.g. refactor: optimize momentum engine"
                                                                        className="mt-2"
                                                                        autoFocus
                                                                    />
                                                                </div>
                                                            </div>
                                                            <DialogFooter>
                                                                <Button onClick={handleCommit} disabled={!commitMessage.trim()}>Commit to Main</Button>
                                                            </DialogFooter>
                                                        </DialogContent>
                                                    </Dialog>
                                                    <Dialog open={isNewFileDialogOpen} onOpenChange={setIsNewFileDialogOpen}>
                                                        <DialogTrigger asChild>
                                                            <Button variant="outline" className="gap-2 border-white/10 hover:bg-white/5" onClick={() => triggerHaptic()}>
                                                                <Plus className="h-4 w-4" /> New File
                                                            </Button>
                                                        </DialogTrigger>
                                                        <DialogContent className="max-w-2xl">
                                                            <DialogHeader>
                                                                <DialogTitle>Create New File</DialogTitle>
                                                                <DialogDescription>Add a new code file to the repository.</DialogDescription>
                                                            </DialogHeader>
                                                            <div className="space-y-4 py-4">
                                                                <div>
                                                                    <Label>Filename</Label>
                                                                    <Input
                                                                        value={newFileName}
                                                                        onChange={e => setNewFileName(e.target.value)}
                                                                        placeholder="e.g. src/auth/Login.tsx"
                                                                        className="mt-2 font-mono text-sm"
                                                                    />
                                                                </div>
                                                                <div>
                                                                    <Label>Code Content</Label>
                                                                    <Textarea
                                                                        value={newFileContent}
                                                                        onChange={e => setNewFileContent(e.target.value)}
                                                                        placeholder="// Paste or write your code here..."
                                                                        className="mt-2 font-mono text-xs min-h-[300px] bg-slate-950 text-slate-300"
                                                                    />
                                                                </div>
                                                            </div>
                                                            <DialogFooter>
                                                                <Button onClick={handleCreateFile} disabled={!newFileName.trim()}>Create File</Button>
                                                            </DialogFooter>
                                                        </DialogContent>
                                                    </Dialog>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    {projectTab === 'board' ? (
                                        <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-6 md:overflow-hidden h-auto md:h-full p-4 md:p-6 pt-0">
                                            {/* To Do Column */}
                                            <div className="flex flex-col bg-slate-900 rounded-xl border border-slate-800 h-full overflow-hidden">
                                                <div className="p-3 bg-white/5 border-b border-white/5 font-semibold text-sm flex justify-between">
                                                    <span>To Do</span>
                                                    <Badge variant="secondary" className="text-[10px]">{tasks.filter(t => t.status === 'todo').length}</Badge>
                                                </div>
                                                <ScrollArea className="flex-1 p-3">
                                                    <div className="space-y-3">
                                                        {tasks.filter(t => t.status === 'todo').map((task: any) => (
                                                            <Card key={task.id} className="bg-slate-800 border-slate-700 cursor-pointer hover:border-slate-500 transition-all group">
                                                                <CardContent className="p-3 space-y-3">
                                                                    <div className="flex justify-between items-start gap-2">
                                                                        <p className="text-sm font-medium leading-tight text-slate-200 group-hover:text-blue-400 transition-colors">{task.title}</p>
                                                                        <Button variant="ghost" size="icon" className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => moveTask(task.id, 'in-progress')}><ChevronRight className="h-4 w-4 text-muted-foreground" /></Button>
                                                                    </div>
                                                                    <div className="flex justify-between items-center">
                                                                        <div className="flex gap-2">
                                                                            <Badge variant="outline" className={`text-[10px] px-1.5 py-0 h-5 border-0 ${task.priority === 'Critical' ? 'bg-red-500/20 text-red-400' : task.priority === 'High' ? 'bg-orange-500/20 text-orange-400' : 'bg-blue-500/20 text-blue-400'}`}>
                                                                                {task.priority || 'Normal'}
                                                                            </Badge>
                                                                        </div>
                                                                        <div className="flex items-center gap-2 text-[10px] text-slate-500">
                                                                            <Clock className="h-3 w-3" /> {task.due || 'No date'}
                                                                            <Avatar className="h-5 w-5 ml-1 ring-1 ring-slate-700">
                                                                                <AvatarFallback className="text-[9px] bg-slate-700 text-slate-300">{task.assignee[0]}</AvatarFallback>
                                                                            </Avatar>
                                                                        </div>
                                                                    </div>
                                                                </CardContent>
                                                            </Card>
                                                        ))}
                                                        {tasks.filter(t => t.status === 'todo').length === 0 && (
                                                            <div className="text-center py-8 text-muted-foreground text-xs opacity-50">Empty</div>
                                                        )}
                                                    </div>
                                                </ScrollArea>
                                            </div>

                                            {/* In Progress Column */}
                                            <div className="flex flex-col bg-slate-900 rounded-xl border border-slate-800 h-full overflow-hidden">
                                                <div className="p-3 bg-blue-500/10 border-b border-blue-500/20 text-blue-400 font-semibold text-sm flex justify-between">
                                                    <span>In Progress</span>
                                                    <Badge variant="secondary" className="text-[10px] bg-blue-500/20 text-blue-300">{tasks.filter(t => t.status === 'in-progress').length}</Badge>
                                                </div>
                                                <ScrollArea className="flex-1 p-3">
                                                    <div className="space-y-3">
                                                        {tasks.filter(t => t.status === 'in-progress').map((task: any) => (
                                                            <Card key={task.id} className="bg-slate-800 border-l-2 border-l-blue-500 border-slate-700">
                                                                <CardContent className="p-3 space-y-2">
                                                                    <p className="text-sm font-medium leading-tight">{task.title}</p>
                                                                    <div className="flex justify-between items-center">
                                                                        <div className="flex items-center gap-1 text-[10px] text-blue-300">
                                                                            <Clock className="h-3 w-3" /> Working
                                                                        </div>
                                                                        <Button variant="ghost" size="icon" className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => moveTask(task.id, 'done')}><CheckCircle2 className="h-4 w-4 text-green-500" /></Button>
                                                                    </div>
                                                                    <div className="flex justify-between items-center mt-2">
                                                                        <Badge variant="secondary" className="text-[10px] bg-blue-500/10 text-blue-400 border-blue-500/20">{task.priority}</Badge>
                                                                        <Avatar className="h-5 w-5 ring-1 ring-slate-700">
                                                                            <AvatarFallback className="text-[9px] bg-slate-700 text-slate-300">{task.assignee[0]}</AvatarFallback>
                                                                        </Avatar>
                                                                    </div>
                                                                </CardContent>
                                                            </Card>
                                                        ))}
                                                    </div>
                                                </ScrollArea>
                                            </div>

                                            {/* Done Column */}
                                            <div className="flex flex-col bg-slate-900 rounded-xl border border-slate-800 h-full overflow-hidden">
                                                <div className="p-3 bg-green-500/10 border-b border-green-500/20 text-green-400 font-semibold text-sm flex justify-between">
                                                    <span>Done</span>
                                                    <Badge variant="secondary" className="text-[10px] bg-green-500/20 text-green-300">{tasks.filter(t => t.status === 'done').length}</Badge>
                                                </div>
                                                <ScrollArea className="flex-1 p-3">
                                                    <div className="space-y-3">
                                                        {tasks.filter(t => t.status === 'done').map((task: any) => (
                                                            <Card key={task.id} className="bg-slate-800 border-slate-700 opacity-60 hover:opacity-100 transition-opacity">
                                                                <CardContent className="p-3 space-y-2">
                                                                    <p className="text-sm font-medium leading-tight line-through text-muted-foreground">{task.title}</p>
                                                                    <div className="flex justify-between items-center">
                                                                        <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-5 border-green-500/20 text-green-500">Completed</Badge>
                                                                    </div>
                                                                </CardContent>
                                                            </Card>
                                                        ))}
                                                    </div>
                                                </ScrollArea>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="flex-1 flex overflow-hidden border border-white/10 rounded-xl bg-slate-950">
                                            {/* File Tree */}
                                            <div className="w-64 border-r border-slate-800 flex flex-col bg-slate-900">
                                                <div className="p-3 border-b border-white/10 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                                    Files
                                                </div>
                                                <ScrollArea className="flex-1">
                                                    <div className="p-2 space-y-1">
                                                        {repoFiles.map((file, idx) => (
                                                            <button
                                                                key={idx}
                                                                onClick={() => setSelectedRepoFile(file)}
                                                                className={`w-full text-left px-3 py-2 rounded-md text-sm flex items-center gap-2 transition-colors ${selectedRepoFile?.name === file.name ? 'bg-blue-600/20 text-blue-400' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}
                                                            >
                                                                <Code2 className="h-4 w-4 opacity-70" />
                                                                <span className="truncate">{file.name}</span>
                                                            </button>
                                                        ))}
                                                    </div>
                                                </ScrollArea>
                                            </div>
                                            {/* Code Viewer */}
                                            <div className="flex-1 flex flex-col bg-slate-950 relative">
                                                {selectedRepoFile ? (
                                                    <>
                                                        <div className="flex items-center justify-between p-3 border-b border-white/10 bg-slate-900/30">
                                                            <span className="text-sm font-mono text-slate-300">{selectedRepoFile.name}</span>
                                                            <span className="text-xs text-muted-foreground">{formatDistanceToNow(selectedRepoFile.updatedAt)} ago</span>
                                                        </div>
                                                        <ScrollArea className="flex-1 p-4">
                                                            <div className="flex">
                                                                <div className="flex flex-col text-right pr-4 select-none text-slate-700 text-xs font-mono leading-relaxed border-r border-white/5 mr-4 w-8">
                                                                    {selectedRepoFile.content.split('\n').map((_, i) => (
                                                                        <span key={i}>{i + 1}</span>
                                                                    ))}
                                                                </div>
                                                                <pre className="text-sm font-mono leading-relaxed text-blue-100 whitespace-pre-wrap flex-1">
                                                                    {selectedRepoFile.content}
                                                                </pre>
                                                            </div>
                                                        </ScrollArea>
                                                    </>
                                                ) : (
                                                    <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                                                        <Code2 className="h-12 w-12 mb-4 opacity-20" />
                                                        <p>Select a file to view code</p>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* RESOURCES TAB */}
                            {activeGroupTab === "resources" && (
                                <ScrollArea className="flex-1 p-4 bg-black/40">
                                    <div className="space-y-6">
                                        <div className="bg-white/5 border border-white/5 rounded-2xl p-6">
                                            <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                                                <StickyNote className="w-5 h-5 text-purple-400" />
                                                Community Notes
                                            </h3>

                                            {notes.length === 0 ? (
                                                <div className="text-center py-10 opacity-50">
                                                    <StickyNote className="w-12 h-12 mx-auto mb-3 text-purple-400/50" />
                                                    <p className="text-sm text-gray-400">No notes yet. Share a quick thought!</p>
                                                    <div className="mt-4">
                                                        <Dialog open={isNoteOpen} onOpenChange={setIsNoteOpen}>
                                                            <DialogTrigger asChild>
                                                                <Button variant="outline" size="sm" className="border-purple-500/30 text-purple-300 hover:bg-purple-500/10">
                                                                    Create Note
                                                                </Button>
                                                            </DialogTrigger>
                                                            <DialogContent>
                                                                <DialogHeader>
                                                                    <DialogTitle>Create Shared Note</DialogTitle>
                                                                    <DialogDescription>Share important information with your group.</DialogDescription>
                                                                </DialogHeader>
                                                                <div className="space-y-4 py-4">
                                                                    <div className="space-y-2">
                                                                        <Label>Title</Label>
                                                                        <Input value={noteTitle} onChange={e => setNoteTitle(e.target.value)} placeholder="e.g. React Hooks Cheat Sheet" />
                                                                    </div>
                                                                    <div className="space-y-2">
                                                                        <Label>Content</Label>
                                                                        <Textarea value={noteContent} onChange={e => setNoteContent(e.target.value)} placeholder="Paste your code or notes here..." className="min-h-[200px]" />
                                                                    </div>
                                                                </div>
                                                                <DialogFooter>
                                                                    <Button onClick={handleCreateNote} disabled={!noteTitle || !noteContent}>Share Note</Button>
                                                                </DialogFooter>
                                                            </DialogContent>
                                                        </Dialog>
                                                    </div>
                                                </div>
                                            ) : (
                                                <>
                                                    <div className="flex justify-end mb-4">
                                                        <Dialog open={isNoteOpen} onOpenChange={setIsNoteOpen}>
                                                            <DialogTrigger asChild>
                                                                <Button size="sm" className="gap-2 bg-gradient-to-r from-purple-600 to-indigo-600 border-0">
                                                                    <Plus className="h-4 w-4" /> New Note
                                                                </Button>
                                                            </DialogTrigger>
                                                            <DialogContent>
                                                                <DialogHeader>
                                                                    <DialogTitle>Create Shared Note</DialogTitle>
                                                                    <DialogDescription>Share important information with your group.</DialogDescription>
                                                                </DialogHeader>
                                                                <div className="space-y-4 py-4">
                                                                    <div className="space-y-2">
                                                                        <Label>Title</Label>
                                                                        <Input value={noteTitle} onChange={e => setNoteTitle(e.target.value)} placeholder="e.g. React Hooks Cheat Sheet" />
                                                                    </div>
                                                                    <div className="space-y-2">
                                                                        <Label>Content</Label>
                                                                        <Textarea value={noteContent} onChange={e => setNoteContent(e.target.value)} placeholder="Paste your code or notes here..." className="min-h-[200px]" />
                                                                    </div>
                                                                </div>
                                                                <DialogFooter>
                                                                    <Button onClick={handleCreateNote} disabled={!noteTitle || !noteContent}>Share Note</Button>
                                                                </DialogFooter>
                                                            </DialogContent>
                                                        </Dialog>
                                                    </div>
                                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                        {notes.map(note => (
                                                            <Card key={note.id} className="bg-black/40 border-white/5 hover:border-purple-500/30 transition-all group">
                                                                <CardContent className="p-4">
                                                                    <div className="flex items-start justify-between mb-2">
                                                                        <div className="flex items-center gap-2">
                                                                            <Avatar className="w-6 h-6 border-2 border-purple-500/20">
                                                                                <AvatarFallback className="text-[10px] bg-purple-900/50 text-purple-200">
                                                                                    {note.userName.substring(0, 2).toUpperCase()}
                                                                                </AvatarFallback>
                                                                            </Avatar>
                                                                            <span className="text-xs text-gray-400">{note.userName}</span>
                                                                        </div>
                                                                        <span className="text-[10px] text-gray-500">
                                                                            {formatDistanceToNow(note.timestamp, { addSuffix: true })}
                                                                        </span>
                                                                    </div>
                                                                    <div className="prose prose-invert prose-sm max-w-none">
                                                                        <p className="text-gray-300 text-sm whitespace-pre-wrap">{note.content}</p>
                                                                    </div>
                                                                </CardContent>
                                                            </Card>
                                                        ))}
                                                    </div>
                                                </>
                                            )}
                                        </div>

                                        <div className="bg-white/5 border border-white/5 rounded-2xl p-6">
                                            <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                                                <Video className="w-5 h-5 text-blue-400" />
                                                Shared Videos
                                            </h3>

                                            {videos.length === 0 ? (
                                                <div className="text-center py-10 opacity-50">
                                                    <Video className="w-12 h-12 mx-auto mb-3 text-blue-400/50" />
                                                    <p className="text-sm text-gray-400">No videos shared yet.</p>
                                                    <div className="mt-4">
                                                        <Dialog open={isVideoOpen} onOpenChange={setIsVideoOpen}>
                                                            <DialogTrigger asChild>
                                                                <Button variant="outline" size="sm" className="border-blue-500/30 text-blue-300 hover:bg-blue-500/10">
                                                                    Share Video
                                                                </Button>
                                                            </DialogTrigger>
                                                            <DialogContent>
                                                                <DialogHeader>
                                                                    <DialogTitle>Share Learning Video</DialogTitle>
                                                                    <DialogDescription>Share a YouTube video link with the community.</DialogDescription>
                                                                </DialogHeader>
                                                                <div className="space-y-4 py-4">
                                                                    <div className="space-y-2">
                                                                        <Label>Video URL</Label>
                                                                        <Input value={videoUrl} onChange={e => setVideoUrl(e.target.value)} placeholder="e.g. YouTube URL" />
                                                                    </div>
                                                                    <div className="space-y-2">
                                                                        <Label>Description</Label>
                                                                        <Input value={videoDesc} onChange={e => setVideoDesc(e.target.value)} placeholder="What is this video about?" />
                                                                    </div>
                                                                </div>
                                                                <DialogFooter>
                                                                    <Button onClick={handleShareVideo} disabled={!videoUrl}>Share Video</Button>
                                                                </DialogFooter>
                                                            </DialogContent>
                                                        </Dialog>
                                                    </div>
                                                </div>
                                            ) : (
                                                <>
                                                    <div className="flex justify-end mb-4">
                                                        <Dialog open={isVideoOpen} onOpenChange={setIsVideoOpen}>
                                                            <DialogTrigger asChild>
                                                                <Button size="sm" className="gap-2 bg-gradient-to-r from-blue-600 to-cyan-600 border-0">
                                                                    <Plus className="h-4 w-4" /> Share Video
                                                                </Button>
                                                            </DialogTrigger>
                                                            <DialogContent>
                                                                <DialogHeader>
                                                                    <DialogTitle>Share Learning Video</DialogTitle>
                                                                    <DialogDescription>Share a YouTube video link with the community.</DialogDescription>
                                                                </DialogHeader>
                                                                <div className="space-y-4 py-4">
                                                                    <div className="space-y-2">
                                                                        <Label>Video URL</Label>
                                                                        <Input value={videoUrl} onChange={e => setVideoUrl(e.target.value)} placeholder="e.g. YouTube URL" />
                                                                    </div>
                                                                    <div className="space-y-2">
                                                                        <Label>Description</Label>
                                                                        <Input value={videoDesc} onChange={e => setVideoDesc(e.target.value)} placeholder="What is this video about?" />
                                                                    </div>
                                                                </div>
                                                                <DialogFooter>
                                                                    <Button onClick={handleShareVideo} disabled={!videoUrl}>Share Video</Button>
                                                                </DialogFooter>
                                                            </DialogContent>
                                                        </Dialog>
                                                    </div>
                                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                        {videos.map(video => (
                                                            <Card key={video.id} className="bg-black/40 border-white/5 hover:border-blue-500/30 transition-all overflow-hidden group">
                                                                <div className="aspect-video bg-black relative">
                                                                    <div className="absolute inset-0 flex items-center justify-center bg-white/5">
                                                                        <PlayCircle className="w-12 h-12 text-white/50 group-hover:text-blue-400 transition-colors" />
                                                                    </div>
                                                                    <div className="absolute bottom-2 right-2 bg-black/80 px-2 py-1 rounded text-[10px] text-white">
                                                                        Video
                                                                    </div>
                                                                </div>
                                                                <CardContent className="p-3">
                                                                    <div className="flex items-center gap-2 mb-2">
                                                                        <Avatar className="w-5 h-5 border border-white/10">
                                                                            <AvatarFallback className="text-[8px] bg-blue-900/50 text-blue-200">
                                                                                {video.userName.substring(0, 2).toUpperCase()}
                                                                            </AvatarFallback>
                                                                        </Avatar>
                                                                        <p className="text-xs text-gray-400 truncate flex-1">
                                                                            Shared by {video.userName}
                                                                        </p>
                                                                        <span className="text-[10px] text-gray-600">
                                                                            {formatDistanceToNow(video.timestamp)}
                                                                        </span>
                                                                    </div>
                                                                    <p className="text-sm text-gray-200 line-clamp-2">{video.content}</p>
                                                                </CardContent>
                                                            </Card>
                                                        ))}
                                                    </div>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </ScrollArea>
                            )}

                        </div>

                        {/* LIVE ROOM INTEGRATION */}
                        {isLiveRoomActive && (
                            <div className={`p-4 bg-black/20 backdrop-blur-md border-t border-white/10 flex justify-center gap-4 ${isMuted ? 'border-red-500/20' : ''}`}>
                                <Button
                                    variant="outline"
                                    size="icon"
                                    className={`rounded-full h-12 w-12 transition-all active:scale-90 ${isMuted ? 'bg-red-500/20 text-red-500 border-red-500/40 shadow-lg shadow-red-900/40' : 'bg-slate-800 border-slate-700 hover:bg-slate-700 hover:text-white'}`}
                                    onClick={() => {
                                        toggleMute();
                                        triggerHaptic(ImpactStyle.Light);
                                    }}
                                >
                                    {isMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
                                </Button>
                                <Button
                                    variant="outline"
                                    size="icon"
                                    className={`rounded-full h-12 w-12 transition-all active:scale-90 ${isVideoOff ? 'bg-red-500/20 text-red-500 border-red-500/40 shadow-lg shadow-red-900/40' : 'bg-slate-800 border-slate-700 hover:bg-slate-700 hover:text-white'}`}
                                    onClick={() => {
                                        toggleVideo();
                                        triggerHaptic(ImpactStyle.Light);
                                    }}
                                >
                                    {isVideoOff ? <VideoOff className="h-5 w-5" /> : <Video className="h-5 w-5" />}
                                </Button>
                                <Button
                                    variant="outline"
                                    size="icon"
                                    className={`rounded-full h-12 w-12 transition-all active:scale-90 ${isScreenSharing ? 'bg-indigo-500/20 text-indigo-400 border-indigo-500/40 shadow-lg shadow-indigo-900/40' : 'bg-slate-800 border-slate-700 hover:bg-slate-700 hover:text-white'}`}
                                    onClick={() => {
                                        toggleScreenShare();
                                        triggerHaptic(ImpactStyle.Medium);
                                    }}
                                >
                                    <Monitor className="h-5 w-5" />
                                </Button>
                                <Button
                                    variant="destructive"
                                    size="icon"
                                    className="rounded-full h-12 w-12 transition-all active:scale-90 shadow-lg shadow-red-900/50"
                                    onClick={() => {
                                        setIsLiveRoomActive(false);
                                        triggerHaptic(ImpactStyle.Heavy);
                                    }}
                                >
                                    <Phone className="h-5 w-5 rotate-135" />
                                </Button>
                            </div>
                        )}
                    </div>

                    {/* RIGHT PANEL (Live Room / Analysis) */}
                    {(isLiveRoomActive || isAnalysisOpen) && (
                        <>
                            <div
                                className="w-1 bg-[#020617] hover:bg-blue-500 cursor-col-resize flex items-center justify-center transition-colors group z-20"
                                onMouseDown={handleMouseDown}
                            >
                                <div className="h-8 w-1 bg-slate-700 rounded-full group-hover:bg-blue-200" />
                            </div>

                            <div className="flex-1 bg-[#020617] relative flex flex-col min-w-[300px] border-l border-white/10">
                                {isLiveRoomActive ? (
                                    <div className="flex-1 flex flex-col overflow-hidden">
                                        <div className="p-4 border-b border-white/5 flex items-center justify-between">
                                            <div className="flex items-center gap-3">
                                                <div className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
                                                <h4 className="text-white font-bold tracking-tight">STUDIO LIVE</h4>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <Badge variant="outline" className="bg-white/5 border-white/10 text-white/60 font-mono text-[10px]">
                                                    <Users className="h-3 w-3 mr-1" /> 3 ONLINE
                                                </Badge>
                                            </div>
                                        </div>
                                        <div className="flex-1 p-4 grid grid-cols-1 gap-4 overflow-y-auto custom-scrollbar">
                                            {/* Local User Wrapper */}
                                            <div className="relative aspect-video bg-slate-900 rounded-xl overflow-hidden border border-slate-800 ring-1 ring-white/5 shadow-2xl group">
                                                <video
                                                    ref={video => {
                                                        if (video && localStream) video.srcObject = localStream;
                                                    }}
                                                    autoPlay
                                                    muted
                                                    playsInline
                                                    className={`w-full h-full object-cover transform ${isScreenSharing ? '' : 'scale-x-[-1]'}`}
                                                />
                                                <div className="absolute bottom-3 left-3 bg-black/60 backdrop-blur-sm px-3 py-1.5 rounded-lg text-xs font-semibold text-white flex items-center gap-2">
                                                    {user?.displayName || 'You'} {isScreenSharing && '(Screen)'}
                                                    {isMuted && <MicOff className="h-3 w-3 text-red-500" />}
                                                </div>
                                                <div className="absolute top-3 right-3 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse shadow-[0_0_10px_rgba(34,197,94,0.5)]" />
                                                </div>
                                            </div>

                                            {/* Placeholder Peers */}
                                            {[1, 2].map(peer => (
                                                <div key={peer} className="relative aspect-video bg-slate-900 rounded-xl overflow-hidden border border-slate-800 ring-1 ring-white/5 flex items-center justify-center">
                                                    <div className="flex flex-col items-center gap-2 opacity-50">
                                                        <Avatar className="h-16 w-16 mb-2 ring-2 ring-slate-800">
                                                            <AvatarFallback className="bg-slate-800 text-slate-400">P{peer}</AvatarFallback>
                                                        </Avatar>
                                                        <span className="text-xs font-medium text-slate-400">Waiting for peer...</span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ) : (
                                    <div className="flex-1 flex items-center justify-center text-muted-foreground">
                                        Room Analysis Coming Soon
                                    </div>

                                )}
                            </div>
                        </>
                    )}
                </div>
            </div>
        </>
    );
}
