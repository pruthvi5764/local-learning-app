import { useState, useEffect } from 'react';
import { useFeedStore } from '@/store/useFeedStore';
import { useAppStore } from '@/store/useAppStore';
import { Button } from '@/components/ui/button';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { useIsMobile } from '@/hooks/useIsMobile';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Heart, MessageCircle, Share2, Send, Sparkles, LayoutGrid, PlayCircle, Rocket, Users } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import type { PostType } from '@/types';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { ProjectFinder } from '@/components/community/ProjectFinder';
import { GroupsView } from '@/components/community/GroupsView';

import { ReelsPlayer } from '@/components/community/ReelsPlayer';
import { generateLearningUpdate } from '@/lib/ai-service';
import { useCommunityStore } from '@/store/useCommunityStore';
import { SEO } from '@/components/SEO';

export default function CommunityFeed({ defaultTab }: { defaultTab?: "feed" | "squads" | "groups" | "reels" }) {
    const { user } = useAppStore();
    const { posts, addPost, toggleLike, addComment, fetchTrendingPosts } = useFeedStore();
    const { activeGroupId } = useCommunityStore();
    const isMobile = useIsMobile();

    // Fetch live data on mount
    useEffect(() => {
        fetchTrendingPosts();
    }, []);

    // New Post State
    const [newPostContent, setNewPostContent] = useState("");
    const [postType, setPostType] = useState<PostType>('update');
    const [activeCommentBox, setActiveCommentBox] = useState<string | null>(null);
    const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
    const [isGenerating, setIsGenerating] = useState(false);
    const [originalContent, setOriginalContent] = useState<string | null>(null);
    const [showComparison, setShowComparison] = useState(false);

    // Controlled Tab State
    const [activeTab, setActiveTab] = useState(defaultTab || "feed");

    // Auto-switch to groups tab when a group is selected (e.g. from ProjectFinder)
    useEffect(() => {
        if (activeGroupId) {
            // If they were in squads, stay in squads? For now just ensure they are in a view that supports the chat.
            // But activeTab handles the VIEW. The ChatView overrides the list if activeGroupId is set.
            // So we just need to be in EITHER squads or groups tab.
            if (activeTab !== 'squads' && activeTab !== 'groups') {
                setActiveTab("groups");
            }
        }
    }, [activeGroupId]);

    const handlePost = () => {
        if (!newPostContent.trim() || !user) return;
        const userName = user.displayName || user.email?.split('@')[0] || "Anonymous Learner";
        addPost(newPostContent, postType, user.uid, userName);
        setNewPostContent("");
    };

    const triggerHaptic = async (style: ImpactStyle = ImpactStyle.Light) => {
        try { await Haptics.impact({ style }); } catch (e) { }
    };

    const handleCommentSubmit = (postId: string) => {
        const content = commentInputs[postId];
        if (!content?.trim() || !user) return;
        triggerHaptic(ImpactStyle.Medium);
        const userName = user.displayName || user.email?.split('@')[0] || "Anonymous Learner";
        addComment(postId, user.uid, userName, content);
        setCommentInputs(prev => ({ ...prev, [postId]: "" }));
        setActiveCommentBox(null);
    };

    const handleAiDraft = async () => {
        if (!newPostContent.trim()) {
            setNewPostContent("I'm learning React and building a cool community app!");
        }
        setIsGenerating(true);
        setOriginalContent(newPostContent);
        try {
            const hint = newPostContent.trim() || "Web Development and React";
            const generatedText = await generateLearningUpdate(hint);
            setNewPostContent(generatedText);
            setShowComparison(true);
            triggerHaptic(ImpactStyle.Medium);
        } catch (error) {
            console.error("AI Generation failed", error);
        } finally {
            setIsGenerating(false);
        }
    };

    const handleRevert = () => {
        if (originalContent !== null) {
            setNewPostContent(originalContent);
            setOriginalContent(null);
            setShowComparison(false);
            triggerHaptic(ImpactStyle.Light);
        }
    };

    return (
        <div 
            className="min-h-screen bg-[#0A0A0B] text-white px-4 md:px-8"
            style={{ paddingTop: 'calc(1rem + var(--safe-area-inset-top))' }}
        >
            <SEO title="Global Developer Corner" description="Join the developer community to find squads, join study groups, and share knowledge." />
            {/* Glassmorphic Hero Header */}
            <div className="relative py-12 px-4 mb-8 overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10 backdrop-blur-3xl" />
                <div className="absolute inset-0 bg-grid-white/5 mask-[radial-gradient(ellipse_at_center,black,transparent)]" />

                <div className="container max-w-5xl mx-auto relative z-10 text-center space-y-4">
                    <h1 className="text-4xl md:text-6xl font-black tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 animate-in fade-in slide-in-from-bottom-4 duration-700">
                        Global Developer Corner
                    </h1>
                    <p className="text-lg text-slate-400 max-w-2xl mx-auto animate-in fade-in slide-in-from-bottom-5 duration-700 delay-100">
                        Join 10,000+ developers building the future. Collaborate on projects, share knowledge, and level up together.
                    </p>
                </div>
            </div>

            {/* Main Content Area */}
            <div className="container max-w-6xl mx-auto px-4">
                <Tabs
                    value={activeTab}
                    onValueChange={(val) => {
                        const newValue = val as "feed" | "squads" | "groups" | "reels";
                        setActiveTab(newValue);
                        // Always reset active group when switching tabs to ensure we see the LIST view, not a lingering chat.
                        if (newValue === 'squads' || newValue === 'groups' || newValue === 'feed' || newValue === 'reels') {
                            useCommunityStore.getState().setActiveGroup(null);
                        }
                    }}
                    className="w-full space-y-8"
                >
                    {/* Navigation Tabs (Static) */}
                    <div className="flex justify-center pb-8 pt-4">
                        <TabsList className="h-14 p-1 bg-slate-900/50 backdrop-blur-md border border-slate-800 shadow-lg rounded-full px-2 gap-2">
                            <TabsTrigger value="feed" className="rounded-full px-4 py-2 sm:px-6 sm:py-2.5 data-[state=active]:bg-indigo-600 data-[state=active]:text-white text-slate-400 hover:text-slate-200 transition-all">
                                <LayoutGrid className="mr-2 h-4 w-4" /> <span className="hidden sm:inline">Feed</span>
                            </TabsTrigger>
                            <TabsTrigger value="squads" className="hidden md:flex rounded-full px-4 py-2 sm:px-6 sm:py-2.5 data-[state=active]:bg-blue-600 data-[state=active]:text-white text-slate-400 hover:text-slate-200 transition-all">
                                <Rocket className="mr-2 h-4 w-4" /> <span className="hidden sm:inline">Squads</span>
                            </TabsTrigger>
                            <TabsTrigger value="groups" className="rounded-full px-4 py-2 sm:px-6 sm:py-2.5 data-[state=active]:bg-violet-600 data-[state=active]:text-white text-slate-400 hover:text-slate-200 transition-all">
                                <Users className="mr-2 h-4 w-4" /> <span className="hidden sm:inline">Groups</span>
                            </TabsTrigger>
                            <TabsTrigger value="reels" className="rounded-full px-4 py-2 sm:px-6 sm:py-2.5 data-[state=active]:bg-pink-600 data-[state=active]:text-white text-slate-400 hover:text-slate-200 transition-all">
                                <PlayCircle className="mr-2 h-4 w-4" /> <span className="hidden sm:inline">Reels</span>
                            </TabsTrigger>
                        </TabsList>
                    </div>

                    <TabsContent value="feed" className="max-w-2xl mx-auto space-y-6 animate-in fade-in duration-500">
                        {/* Social Composer */}
                        <Card className="border border-slate-800 shadow-sm bg-slate-900 overflow-hidden">
                            <CardContent className="p-4">
                                <div className="flex gap-4">
                                    <Avatar className="h-12 w-12 border-2 border-slate-800 shadow-sm">
                                        <AvatarFallback className="bg-gradient-to-br from-indigo-500 to-purple-500 text-white font-bold">
                                            {user?.email?.[0].toUpperCase() || 'U'}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div className="flex-1 space-y-4">
                                        <div className="relative group/composer">
                                            {showComparison && (
                                                <div className="absolute -top-10 left-0 right-0 flex items-center justify-between px-2 py-1 bg-indigo-500/10 border border-indigo-500/20 rounded-t-lg animate-in fade-in slide-in-from-bottom-2">
                                                    <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">✨ AI Enhanced</span>
                                                    <Button variant="ghost" size="sm" className="h-6 text-[10px] text-slate-400 hover:text-white" onClick={handleRevert}>Revert to Original</Button>
                                                </div>
                                            )}
                                            <div className={`${showComparison ? 'bg-indigo-500/5 ring-1 ring-indigo-500/20 rounded-lg p-3 transition-all duration-500' : ''}`}>
                                                <Textarea
                                                    placeholder="Start a post..."
                                                    className={`min-h-[100px] resize-none border-none shadow-none focus-visible:ring-0 text-lg p-0 bg-transparent text-slate-200 placeholder:text-slate-500`}
                                                    value={newPostContent}
                                                    onChange={(e) => {
                                                        setNewPostContent(e.target.value);
                                                        if (showComparison) setShowComparison(false);
                                                    }}
                                                />
                                            </div>
                                        </div>
                                        <div className="flex flex-wrap items-center justify-between pt-2 border-t border-slate-800 gap-2">
                                            <div className="flex items-center gap-1">
                                                <Button variant="ghost" size="icon" className="text-blue-400 hover:text-blue-300 hover:bg-blue-950/30 rounded-full h-9 w-9">
                                                    <LayoutGrid className="h-5 w-5" />
                                                </Button>
                                                <Button variant="ghost" size="icon" className="text-green-400 hover:text-green-300 hover:bg-green-950/30 rounded-full h-9 w-9">
                                                    <PlayCircle className="h-5 w-5" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={handleAiDraft}
                                                    disabled={isGenerating}
                                                    className="rounded-full text-purple-400 hover:text-purple-300 hover:bg-purple-950/30 ml-2 font-medium"
                                                >
                                                    <Sparkles className="h-4 w-4 mr-1.5" />
                                                    {isGenerating ? "Drafting..." : "AI Rewrite"}
                                                </Button>
                                            </div>
                                            <div className="flex items-center gap-3">
                                                <Select value={postType} onValueChange={(v: string) => setPostType(v as PostType)}>
                                                    <SelectTrigger className="w-[120px] border-none shadow-none bg-slate-800 h-8 rounded-full text-xs font-semibold text-slate-300">
                                                        <SelectValue placeholder="Anyone" />
                                                    </SelectTrigger>
                                                    <SelectContent className="bg-slate-900 border-slate-800 text-slate-300">
                                                        <SelectItem value="update">Public</SelectItem>
                                                        <SelectItem value="question">Question</SelectItem>
                                                        <SelectItem value="resource">Resource</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                                <Button
                                                    onClick={handlePost}
                                                    disabled={!newPostContent.trim()}
                                                    className="rounded-full px-6 font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-none"
                                                >
                                                    Post
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Feed Items */}
                        <div className="space-y-4">
                            {posts.map((post) => (
                                <Card key={post.id} className="overflow-hidden border border-slate-800 shadow-sm hover:shadow-md transition-shadow bg-slate-900">
                                    <div className="p-4 pb-2">
                                        <div className="flex items-start justify-between mb-2">
                                            <div className="flex gap-3">
                                                <Avatar className="h-12 w-12 cursor-pointer border border-slate-700">
                                                    <AvatarFallback className="text-slate-200 bg-slate-800 font-semibold">
                                                        {post.userName[0].toUpperCase()}
                                                    </AvatarFallback>
                                                </Avatar>
                                                <div>
                                                    <div className="flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-2">
                                                        <h3 className="font-bold text-sm text-slate-200 hover:underline cursor-pointer">{post.userName}</h3>
                                                        <div className="font-semibold text-base flex items-center gap-2">
                                                            <span className={`text-[10px] px-2 py-0.5 rounded-full border ${post.type === 'question' ? 'bg-orange-950/30 text-orange-400 border-orange-500/20' : post.type === 'resource' ? 'bg-green-950/30 text-green-400 border-green-500/20' : 'bg-blue-950/30 text-blue-400 border-blue-500/20'}`}>
                                                                {post.type}
                                                            </span>
                                                        </div>
                                                        <div className="text-xs text-slate-500">{formatDistanceToNow(post.timestamp, { addSuffix: true })}</div>
                                                    </div>
                                                </div>
                                            </div>
                                            <Button variant="ghost" size="icon" className="opacity-0 group-hover:opacity-100 transition-opacity text-slate-400 hover:text-white hover:bg-slate-800"><Share2 className="w-4 h-4" /></Button>
                                        </div>
                                        <p className="mb-6 text-slate-300 leading-relaxed whitespace-pre-wrap">{post.content}</p>

                                        <div className="flex items-center gap-6 pt-4 border-t border-slate-800">
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className={`hover:bg-pink-950/30 hover:text-pink-400 ${post.hasLiked ? 'text-pink-400' : 'text-slate-500'} ${isMobile ? 'h-11 px-4' : ''}`}
                                                onClick={() => {
                                                    triggerHaptic();
                                                    toggleLike(post.id, user?.uid || 'anon');
                                                }}
                                            >
                                                <Heart className={`w-4 h-4 mr-2 ${post.hasLiked ? 'fill-current' : ''}`} /> {post.likes}
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="hover:bg-blue-950/30 hover:text-blue-400 text-slate-500"
                                                onClick={() => setActiveCommentBox(activeCommentBox === post.id ? null : post.id)}
                                            >
                                                <MessageCircle className="w-4 h-4 mr-2" /> {post.comments.length}
                                            </Button>
                                        </div>

                                        {activeCommentBox === post.id && (
                                            <div className="mt-6 pt-4 border-t border-slate-800 animate-in fade-in slide-in-from-top-2">
                                                <div className="flex gap-3 mb-4">
                                                    <Avatar className="h-8 w-8">
                                                        <AvatarFallback className="bg-slate-800 text-slate-400 text-xs">U</AvatarFallback>
                                                    </Avatar>
                                                    <div className="flex-1 flex gap-2">
                                                        <Textarea
                                                            placeholder="Write a comment..."
                                                            className="min-h-[40px] h-[40px] py-2 resize-none rounded-2xl bg-slate-950 border-slate-800 text-slate-200 placeholder:text-slate-600 focus:border-slate-700"
                                                            value={commentInputs[post.id] || ""}
                                                            onChange={(e) => setCommentInputs(prev => ({ ...prev, [post.id]: e.target.value }))}
                                                        />
                                                        <Button size="icon" className="rounded-full w-10 h-10 shrink-0 bg-slate-800 hover:bg-slate-700 text-white" onClick={() => handleCommentSubmit(post.id)}>
                                                            <Send className="w-4 h-4" />
                                                        </Button>
                                                    </div>
                                                </div>
                                                <div className="space-y-4 pl-11">
                                                    {post.comments.map(comment => (
                                                        <div key={comment.id} className="bg-slate-950 border border-slate-800 p-3 rounded-2xl rounded-tl-none text-sm text-slate-300">
                                                            <div className="font-semibold text-xs mb-1 flex justify-between text-slate-200">
                                                                {comment.userName}
                                                                <span className="text-slate-500 font-normal">{formatDistanceToNow(comment.timestamp)} ago</span>
                                                            </div>
                                                            {comment.content}
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </Card>
                            ))}
                        </div>
                    </TabsContent>

                    <TabsContent value="squads" className="animate-in fade-in slide-in-from-right-8 duration-500">
                        <ProjectFinder />
                    </TabsContent>


                    <TabsContent value="groups" className="mt-0 focus-visible:outline-none">
                        <GroupsView />
                    </TabsContent>


                    <TabsContent value="reels" className="animate-in fade-in slide-in-from-right-8 duration-500">
                        <ReelsPlayer />
                    </TabsContent>
                </Tabs>
            </div >
        </div >
    );
}
