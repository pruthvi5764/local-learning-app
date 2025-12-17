import { useState, useRef, useEffect } from 'react';
import { RoomAnalysisPanel } from './RoomAnalysisPanel';
import { useCommunityStore } from '@/store/useCommunityStore';
import type { Group, ProjectIdea } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Send, Video, ArrowLeft, Hash, StickyNote, PlayCircle, Plus, Code2, ChevronRight, Phone, CheckCircle2, Clock, Mic, MicOff, Monitor, Users, VideoOff, Sparkles } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { useAppStore } from '@/store/useAppStore';


// Mock Kanban Data
// Mock Kanban Data
const MOCK_TASKS = [
    { id: 't1', title: 'Setup Repo', status: 'done', assignee: 'You' },
    { id: 't2', title: 'Design DB Schema', status: 'in-progress', assignee: 'Sarah' },
    { id: 't3', title: 'Implement Auth', status: 'todo', assignee: 'You' },
    { id: 't4', title: 'Create UI Components', status: 'todo', assignee: 'Unassigned' },
];

// Mock Files Data
const MOCK_FILES = [
    { name: 'README.md', language: 'markdown', content: '# Project Documentation\n\nWelcome to our project!', updatedAt: new Date() },
    { name: 'auth.ts', language: 'typescript', content: 'export const login = () => {\n  console.log("Logged in");\n}', updatedAt: new Date() },
];

export function GroupChatView() {
    const {
        activeGroupId,
        groups,
        projects,
        groupMessages,
        sendGroupMessage,
        activeGroupTab,
        setActiveGroupTab,
        isLiveStudioOpen,
        setActiveGroup
    } = useCommunityStore();

    // Sync local state with global store
    useEffect(() => {
        if (isLiveStudioOpen) {
            setIsLiveRoomActive(true);
        }
    }, [isLiveStudioOpen]);
    const { user } = useAppStore();
    const [inputValue, setInputValue] = useState("");
    const [leftPanelWidth, setLeftPanelWidth] = useState(100);
    const [isAnalysisOpen, setIsAnalysisOpen] = useState(false);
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

    // Project Room State
    const [projectTab, setProjectTab] = useState<"board" | "repo">("board");
    const [tasks, setTasks] = useState(MOCK_TASKS);
    const [newTaskTitle, setNewTaskTitle] = useState("");
    const [isTaskDialogOpen, setIsTaskDialogOpen] = useState(false);

    // Repository State
    const [repoFiles, setRepoFiles] = useState(MOCK_FILES);
    const [selectedRepoFile, setSelectedRepoFile] = useState<typeof MOCK_FILES[0] | null>(null);
    const [isNewFileDialogOpen, setIsNewFileDialogOpen] = useState(false);
    const [newFileName, setNewFileName] = useState("");
    const [newFileContent, setNewFileContent] = useState("");

    const handleCreateFile = () => {
        if (!newFileName.trim()) return;
        const newFile = {
            name: newFileName,
            language: 'typescript', // simplistic detection could go here
            content: newFileContent,
            updatedAt: new Date()
        };
        setRepoFiles([...repoFiles, newFile]);
        setNewFileName("");
        setNewFileContent("");
        setIsNewFileDialogOpen(false);
        setSelectedRepoFile(newFile);
    };

    const group = groups.find(g => g.id === activeGroupId);
    const project = projects.find(p => p.id === activeGroupId);
    const viewEntity = group || project;
    const isProject = !!project;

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

    if (!viewEntity) return null;

    const getName = (entity: Group | ProjectIdea) => {
        return 'name' in entity ? (entity as Group).name : (entity as ProjectIdea).title;
    };

    const handleSend = (type: 'text' | 'note' | 'video' = 'text', content?: string) => {
        if (!activeGroupId) return;

        const finalContent = content || inputValue;
        if (!finalContent.trim()) return;

        sendGroupMessage(activeGroupId, {
            content: finalContent,
            type: type
        });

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

    const handleAddTask = (status: string) => {
        if (!newTaskTitle.trim()) return;
        const newTask = {
            id: 't' + Date.now(),
            title: newTaskTitle,
            status,
            assignee: user?.displayName || 'You'
        };
        setTasks([...tasks, newTask]);
        setNewTaskTitle("");
        setIsTaskDialogOpen(false);
    };

    const moveTask = (taskId: string, newStatus: string) => {
        setTasks(tasks.map(t => t.id === taskId ? { ...t, status: newStatus } : t));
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

    return (
        <>
            <div className="flex flex-col h-full bg-background/40 backdrop-blur-xl border-x border-white/5 relative transition-all duration-500">
                {/* Decorative Background Elements */}
                <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-purple-500/10 rounded-full blur-3xl pointer-events-none -z-10" />
                <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-blue-500/10 rounded-full blur-3xl pointer-events-none -z-10" />

                {/* Top Bar with Navigation & Tabs */}
                <div className="flex flex-col border-b border-white/5 bg-black/20 backdrop-blur-md z-20">
                    <div className="flex items-center justify-between p-4 pb-2">
                        <div className="flex items-center gap-4">
                            <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-white" onClick={() => setActiveGroup(null)}>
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
                            <Button
                                variant={isLiveRoomActive ? "destructive" : "outline"}
                                size="sm"
                                className={`gap-2 ${isLiveRoomActive ? 'animate-pulse' : 'bg-green-500/10 text-green-500 border-green-500/20 hover:bg-green-500/20'}`}
                                onClick={() => setIsLiveRoomActive(!isLiveRoomActive)}
                            >
                                {isLiveRoomActive ? <Phone className="h-4 w-4" /> : <Video className="h-4 w-4" />}
                                {isLiveRoomActive ? "Leave Room" : "Join Live Room"}
                            </Button>

                            <Button
                                variant={isAnalysisOpen ? "default" : "ghost"}
                                size="sm"
                                className={`gap-2 ${isAnalysisOpen ? 'bg-indigo-600 hover:bg-indigo-700 text-white' : 'text-indigo-400 hover:bg-indigo-500/10'}`}
                                onClick={() => setIsAnalysisOpen(!isAnalysisOpen)}
                                title="Toggle AI Analyst"
                            >
                                <Sparkles className="h-4 w-4" />
                                <span className="hidden md:inline">AI Analyst</span>
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Main Layout Container - Flex Row if Live Room is Active */}
                <div ref={containerRef} className={`flex flex-1 overflow-hidden relative ${isLiveRoomActive ? 'flex-row' : 'flex-col'}`}>

                    {/* LEFT/MAIN PANEL (Content) */}
                    <div
                        className={`flex flex-col relative transition-all duration-300 ${isLiveRoomActive ? 'border-r border-white/10' : 'w-full h-full'}`}
                        style={isLiveRoomActive ? { width: `${leftPanelWidth}%` } : undefined}
                    >

                        {/* Tabs Navigation (Only shown here if not in Live Room or if we want tabs above content) */}
                        <div className="px-4 py-2 border-b border-white/5 bg-black/20 backdrop-blur-md z-10">
                            <Tabs value={activeGroupTab} onValueChange={setActiveGroupTab} className="w-full">
                                <TabsList className="bg-white/5 border border-white/5">
                                    <TabsTrigger value="chat">Chat</TabsTrigger>
                                    <TabsTrigger value="notes">Shared Notes ({notes.length})</TabsTrigger>
                                    <TabsTrigger value="videos">Videos ({videos.length})</TabsTrigger>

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
                                    <div className="p-4 bg-black/20 backdrop-blur-md border-t border-white/5">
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
                            {/* Other Tabs content will be below, I need to restructure the file to remove the duplicates or just wrap this section */}
                            {/* PROJECT BOARD & REPO TAB */}
                            {activeGroupTab === "project" && (
                                <div className="absolute inset-0 flex flex-col p-6 bg-slate-950/50">
                                    <div className="flex justify-between items-center mb-6">
                                        <div>
                                            <h3 className="text-2xl font-bold text-white flex items-center gap-2">
                                                <Code2 className="h-6 w-6 text-blue-400" />
                                                Project Room
                                            </h3>
                                            <p className="text-muted-foreground text-xs mt-1">Manage tasks and share code</p>
                                        </div>

                                        <div className="bg-slate-900/50 p-1 rounded-lg border border-white/10 flex">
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
                                                <Code2 className="h-3 w-3 mr-2" /> Code Repository
                                            </Button>
                                        </div>

                                        {projectTab === 'board' ? (
                                            <Dialog open={isTaskDialogOpen} onOpenChange={setIsTaskDialogOpen}>
                                                <DialogTrigger asChild>
                                                    <Button className="gap-2 bg-blue-600 hover:bg-blue-500"><Plus className="h-4 w-4" /> New Task</Button>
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
                                            <Dialog open={isNewFileDialogOpen} onOpenChange={setIsNewFileDialogOpen}>
                                                <DialogTrigger asChild>
                                                    <Button className="gap-2 bg-green-600 hover:bg-green-500"><Plus className="h-4 w-4" /> New File</Button>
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
                                        )}
                                    </div>

                                    {projectTab === 'board' ? (
                                        <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-6 overflow-hidden h-full">
                                            {/* To Do Column */}
                                            <div className="flex flex-col bg-slate-900/40 rounded-xl border border-white/5 h-full overflow-hidden">
                                                <div className="p-3 bg-white/5 border-b border-white/5 font-semibold text-sm flex justify-between">
                                                    <span>To Do</span>
                                                    <Badge variant="secondary" className="text-[10px]">{tasks.filter(t => t.status === 'todo').length}</Badge>
                                                </div>
                                                <ScrollArea className="flex-1 p-3">
                                                    <div className="space-y-3">
                                                        {tasks.filter(t => t.status === 'todo').map(task => (
                                                            <Card key={task.id} className="bg-slate-800/50 border-white/5 cursor-pointer hover:border-white/20 transition-all">
                                                                <CardContent className="p-3 space-y-2">
                                                                    <p className="text-sm font-medium leading-tight">{task.title}</p>
                                                                    <div className="flex justify-between items-center">
                                                                        <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-5 opacity-50">{task.assignee}</Badge>
                                                                        <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => moveTask(task.id, 'in-progress')}><ChevronRight className="h-4 w-4 text-muted-foreground" /></Button>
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
                                            <div className="flex flex-col bg-slate-900/40 rounded-xl border border-white/5 h-full overflow-hidden">
                                                <div className="p-3 bg-blue-500/10 border-b border-blue-500/20 text-blue-400 font-semibold text-sm flex justify-between">
                                                    <span>In Progress</span>
                                                    <Badge variant="secondary" className="text-[10px] bg-blue-500/20 text-blue-300">{tasks.filter(t => t.status === 'in-progress').length}</Badge>
                                                </div>
                                                <ScrollArea className="flex-1 p-3">
                                                    <div className="space-y-3">
                                                        {tasks.filter(t => t.status === 'in-progress').map(task => (
                                                            <Card key={task.id} className="bg-slate-800/80 border-l-2 border-l-blue-500 border-white/5">
                                                                <CardContent className="p-3 space-y-2">
                                                                    <p className="text-sm font-medium leading-tight">{task.title}</p>
                                                                    <div className="flex justify-between items-center">
                                                                        <div className="flex items-center gap-1 text-[10px] text-blue-300">
                                                                            <Clock className="h-3 w-3" /> Working
                                                                        </div>
                                                                        <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => moveTask(task.id, 'done')}><CheckCircle2 className="h-4 w-4 text-green-500" /></Button>
                                                                    </div>
                                                                </CardContent>
                                                            </Card>
                                                        ))}
                                                    </div>
                                                </ScrollArea>
                                            </div>

                                            {/* Done Column */}
                                            <div className="flex flex-col bg-slate-900/40 rounded-xl border border-white/5 h-full overflow-hidden">
                                                <div className="p-3 bg-green-500/10 border-b border-green-500/20 text-green-400 font-semibold text-sm flex justify-between">
                                                    <span>Done</span>
                                                    <Badge variant="secondary" className="text-[10px] bg-green-500/20 text-green-300">{tasks.filter(t => t.status === 'done').length}</Badge>
                                                </div>
                                                <ScrollArea className="flex-1 p-3">
                                                    <div className="space-y-3">
                                                        {tasks.filter(t => t.status === 'done').map(task => (
                                                            <Card key={task.id} className="bg-slate-800/50 border-white/5 opacity-60 hover:opacity-100 transition-opacity">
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
                                            <div className="w-64 border-r border-white/10 flex flex-col bg-slate-900/50">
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
                                                            <pre className="text-sm font-mono leading-relaxed text-blue-100 whitespace-pre-wrap">
                                                                {selectedRepoFile.content}
                                                            </pre>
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

                            {/* NOTES TAB */}
                            {activeGroupTab === "notes" && (
                                <div className="h-full flex flex-col">
                                    <div className="p-4 border-b border-white/5 flex justify-end">
                                        <Dialog open={isNoteOpen} onOpenChange={setIsNoteOpen}>
                                            <DialogTrigger asChild>
                                                <Button className="gap-2 bg-gradient-to-r from-purple-600 to-indigo-600 border-0">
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
                                    <ScrollArea className="flex-1 p-6">
                                        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                            {notes.length === 0 ? (
                                                <div className="col-span-full text-center py-20 text-muted-foreground">
                                                    <StickyNote className="h-12 w-12 mx-auto mb-4 opacity-20" />
                                                    <p>No notes shared yet.</p>
                                                    <p className="text-sm">Click "New Note" to start sharing.</p>
                                                </div>
                                            ) : (
                                                notes.map(note => (
                                                    <Card key={note.id} className="bg-yellow-500/5 border-yellow-500/20 backdrop-blur-sm overflow-hidden hover:border-yellow-500/40 transition-all">
                                                        <CardHeader className="pb-2">
                                                            <div className="flex justify-between items-start">
                                                                <div className="flex items-center gap-2">
                                                                    <Avatar className="h-6 w-6">
                                                                        <AvatarFallback className="text-[10px]">{note.userName[0]}</AvatarFallback>
                                                                    </Avatar>
                                                                    <span className="text-xs font-semibold text-muted-foreground">{note.userName}</span>
                                                                </div>
                                                                <span className="text-[10px] text-muted-foreground">{formatDistanceToNow(note.timestamp)}</span>
                                                            </div>
                                                        </CardHeader>
                                                        <CardContent>
                                                            <p className="text-sm leading-relaxed whitespace-pre-wrap font-mono text-foreground/80">{note.content}</p>
                                                        </CardContent>
                                                    </Card>
                                                ))
                                            )}
                                        </div>
                                    </ScrollArea>
                                </div>
                            )}

                            {/* VIDEOS TAB */}
                            {activeGroupTab === "videos" && (
                                <div className="h-full flex flex-col">
                                    <div className="p-4 border-b border-white/5 flex justify-end">
                                        <Dialog open={isVideoOpen} onOpenChange={setIsVideoOpen}>
                                            <DialogTrigger asChild>
                                                <Button className="gap-2 bg-gradient-to-r from-blue-600 to-cyan-600 border-0">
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
                                    <ScrollArea className="flex-1 p-6">
                                        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                            {videos.length === 0 ? (
                                                <div className="col-span-full text-center py-20 text-muted-foreground">
                                                    <Video className="h-12 w-12 mx-auto mb-4 opacity-20" />
                                                    <p>No videos shared yet.</p>
                                                    <p className="text-sm">Click "Share Video" to add one.</p>
                                                </div>
                                            ) : (
                                                videos.map(video => (
                                                    <Card key={video.id} className="bg-blue-500/5 border-blue-500/20 backdrop-blur-sm overflow-hidden hover:border-blue-500/40 transition-all">
                                                        <CardHeader className="pb-2">
                                                            <div className="flex justify-between items-start">
                                                                <div className="flex items-center gap-2">
                                                                    <Avatar className="h-6 w-6">
                                                                        <AvatarFallback className="text-[10px]">{video.userName[0]}</AvatarFallback>
                                                                    </Avatar>
                                                                    <span className="text-xs font-semibold text-muted-foreground">{video.userName}</span>
                                                                </div>
                                                                <span className="text-[10px] text-muted-foreground">{formatDistanceToNow(video.timestamp)}</span>
                                                            </div>
                                                        </CardHeader>
                                                        <CardContent>
                                                            <div className="aspect-video bg-black/40 rounded-lg flex items-center justify-center mb-2">
                                                                <PlayCircle className="h-12 w-12 text-white/50" />
                                                            </div>
                                                            <p className="text-sm font-medium leading-tight">{video.content}</p>
                                                        </CardContent>
                                                    </Card>
                                                ))
                                            )}
                                        </div>
                                    </ScrollArea>
                                </div>
                            )}

                        </div>
                    </div>

                    {/* RESIZE HANDLE */}
                    {isLiveRoomActive && (
                        <div
                            className={`w-1 h-full cursor-col-resize flex items-center justify-center hover:bg-blue-500/50 transition-colors z-50 ${isDragging ? 'bg-blue-500' : 'bg-transparent'}`}
                            onMouseDown={handleMouseDown}
                        >
                            <div className="h-8 w-1 bg-white/20 rounded-full" />
                        </div>
                    )}

                    {/* RIGHT PANEL - LIVE ROOM (Only visible when active) */}
                    {isLiveRoomActive && (
                        <div
                            className="flex flex-col bg-slate-900 border-l border-white/10 transition-all duration-300 min-w-[300px]"
                            style={{ width: `${100 - leftPanelWidth}%` }}
                        >
                            <div className="p-4 border-b border-white/10 flex justify-between items-center bg-slate-800/50">
                                <span className="flex items-center gap-2 text-green-400 font-semibold text-sm">
                                    <span className="relative flex h-2 w-2">
                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                                        <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                                    </span>
                                    Live Room
                                </span>
                                <span className="text-muted-foreground flex items-center gap-1 text-xs">
                                    <Users className="h-3 w-3" /> 3 Online
                                </span>
                            </div>

                            <ScrollArea className="flex-1 p-3">
                                <div className="flex flex-col gap-3">
                                    {/* Current User - Real Video Feed */}
                                    <div className="relative aspect-video bg-slate-800 rounded-lg overflow-hidden border-2 border-green-500/50 flex items-center justify-center group shadow-md">
                                        {localStream && !isVideoOff ? (
                                            <video
                                                autoPlay
                                                muted
                                                playsInline
                                                ref={(video) => {
                                                    if (video && localStream) {
                                                        video.srcObject = localStream;
                                                    }
                                                }}
                                                className="w-full h-full object-cover transform -scale-x-100"
                                            />
                                        ) : (
                                            <div className="flex flex-col items-center justify-center h-full w-full bg-slate-800">
                                                <Avatar className="h-12 w-12 border-2 border-white/20">
                                                    <AvatarFallback className="bg-blue-600 text-white">ME</AvatarFallback>
                                                </Avatar>
                                                <p className="text-xs text-muted-foreground mt-2">Camera Off</p>
                                            </div>
                                        )}
                                        <div className="absolute bottom-2 right-2 bg-black/60 px-2 py-1 rounded text-xs text-white flex items-center gap-1">
                                            You {isMuted ? <MicOff className="h-3 w-3 text-red-400" /> : <Mic className="h-3 w-3 text-green-400" />}
                                        </div>
                                    </div>

                                    {/* Peer 1 */}
                                    <div className="relative aspect-video bg-slate-800 rounded-lg overflow-hidden border border-white/5 flex items-center justify-center">
                                        <Avatar className="h-10 w-10 border-2 border-white/20">
                                            <AvatarFallback className="bg-purple-600 text-white">SA</AvatarFallback>
                                        </Avatar>
                                        <div className="absolute bottom-2 right-2 bg-black/60 px-1.5 py-0.5 rounded text-[10px] text-white flex items-center gap-1">
                                            Sarah <Mic className="h-2.5 w-2.5 text-green-400" />
                                        </div>
                                        <div className="absolute inset-0 border-2 border-green-500/30 rounded-lg animate-pulse" />
                                    </div>
                                    {/* Peer 2 */}
                                    <div className="relative aspect-video bg-slate-800 rounded-lg overflow-hidden border border-white/5 flex items-center justify-center">
                                        <Avatar className="h-10 w-10 border-2 border-white/20">
                                            <AvatarFallback className="bg-orange-600 text-white">JA</AvatarFallback>
                                        </Avatar>
                                        <div className="absolute bottom-2 right-2 bg-black/60 px-1.5 py-0.5 rounded text-[10px] text-white flex items-center gap-1">
                                            James <MicOff className="h-2.5 w-2.5 text-red-400" />
                                        </div>
                                    </div>
                                </div>
                            </ScrollArea>

                            <div className="p-4 border-t border-white/10 bg-slate-900">
                                <div className="flex justify-center gap-3">
                                    <Button
                                        size="sm"
                                        variant={isMuted ? "destructive" : "outline"}
                                        className={`rounded-full h-10 w-10 p-0 ${!isMuted ? 'bg-slate-800 border-white/10 hover:bg-slate-700' : ''}`}
                                        onClick={toggleMute}
                                    >
                                        {isMuted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant={isVideoOff ? "destructive" : "outline"}
                                        className={`rounded-full h-10 w-10 p-0 ${!isVideoOff ? 'bg-slate-800 border-white/10 hover:bg-slate-700' : ''}`}
                                        onClick={toggleVideo}
                                    >
                                        {isVideoOff ? <VideoOff className="h-4 w-4" /> : <Video className="h-4 w-4" />}
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant={isScreenSharing ? "default" : "outline"}
                                        className={`rounded-full h-10 w-10 p-0 ${!isScreenSharing ? 'bg-slate-800 border-white/10 hover:bg-slate-700' : 'bg-green-600 text-white hover:bg-green-700'}`}
                                        onClick={toggleScreenShare}
                                    >
                                        <Monitor className="h-4 w-4" />
                                    </Button>
                                    <div className="w-px h-10 bg-white/10 mx-1" />
                                    <Button size="sm" variant="outline" className="rounded-full h-10 w-10 p-0 bg-slate-800 border-white/10 hover:bg-slate-700 text-red-400 hover:text-red-300 hover:bg-red-500/10" onClick={() => setIsLiveRoomActive(false)}>
                                        <Phone className="h-4 w-4 rotate-[135deg]" />
                                    </Button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
            {/* AI Room Analysis Panel */}
            {isAnalysisOpen && (
                <RoomAnalysisPanel
                    messages={messages}
                    onClose={() => setIsAnalysisOpen(false)}
                    onAddTask={(task, status) => {
                        console.log("Adding task:", task, status);
                        // Ideally integrate with a To-Do store
                    }}
                />
            )}
        </>
    );
}
