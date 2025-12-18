import { useState, useEffect } from 'react';
import { useFeedStore } from '@/store/useFeedStore';
import { useAppStore } from '@/store/useAppStore';
import { Button } from '@/components/ui/button';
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
import { GroupChatView } from "@/components/community/GroupChatView";
import { ReelsPlayer } from '@/components/community/ReelsPlayer';
import { generateLearningUpdate } from '@/lib/ai-service';
import { useCommunityStore } from '@/store/useCommunityStore';
import { SEO } from '@/components/SEO';

export default function CommunityFeed({ defaultTab }: { defaultTab?: "feed" | "squads" | "groups" | "reels" }) {
    const { user } = useAppStore();
    const { posts, addPost, toggleLike, addComment } = useFeedStore();
    const { activeGroupId } = useCommunityStore();

    // New Post State
    const [newPostContent, setNewPostContent] = useState("");
    const [postType, setPostType] = useState<PostType>('update');
    const [activeCommentBox, setActiveCommentBox] = useState<string | null>(null);
    const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
    const [isGenerating, setIsGenerating] = useState(false);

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

    const handleCommentSubmit = (postId: string) => {
        const content = commentInputs[postId];
        if (!content?.trim() || !user) return;
        const userName = user.displayName || user.email?.split('@')[0] || "Anonymous Learner";
        addComment(postId, user.uid, userName, content);
        setCommentInputs(prev => ({ ...prev, [postId]: "" }));
        setActiveCommentBox(null);
    };

    const handleAiDraft = async () => {
        if (!newPostContent.trim()) setNewPostContent("Drafting an update...");
        setIsGenerating(true);
        try {
            const hint = newPostContent.trim() || "Web Development and React";
            const generatedText = await generateLearningUpdate(hint);
            setNewPostContent(generatedText);
        } catch (error) {
            console.error("AI Generation failed", error);
        } finally {
            setIsGenerating(false);
        }
    };

    return (
        <div className="min-h-screen bg-background pb-20">
            <SEO title="Global Developer Corner" description="Join the developer community to find squads, join study groups, and share knowledge." />
            {/* Glassmorphic Hero Header */}
            <div className="relative py-12 px-4 mb-8 overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10 backdrop-blur-3xl" />
                <div className="absolute inset-0 bg-grid-white/5 mask-[radial-gradient(ellipse_at_center,black,transparent)]" />

                <div className="container max-w-5xl mx-auto relative z-10 text-center space-y-4">
                    <h1 className="text-4xl md:text-6xl font-black tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-primary via-purple-500 to-pink-600 animate-in fade-in slide-in-from-bottom-4 duration-700">
                        Global Developer Corner
                    </h1>
                    <p className="text-lg text-muted-foreground max-w-2xl mx-auto animate-in fade-in slide-in-from-bottom-5 duration-700 delay-100">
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
                        <TabsList className="h-14 p-1 bg-background/80 backdrop-blur-md border shadow-lg rounded-full px-2 gap-2">
                            <TabsTrigger value="feed" className="rounded-full px-4 py-2 sm:px-6 sm:py-2.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-all">
                                <LayoutGrid className="mr-2 h-4 w-4" /> <span className="hidden sm:inline">Feed</span>
                            </TabsTrigger>
                            <TabsTrigger value="squads" className="hidden md:flex rounded-full px-4 py-2 sm:px-6 sm:py-2.5 data-[state=active]:bg-blue-500 data-[state=active]:text-white transition-all">
                                <Rocket className="mr-2 h-4 w-4" /> <span className="hidden sm:inline">Squads</span>
                            </TabsTrigger>
                            <TabsTrigger value="groups" className="rounded-full px-4 py-2 sm:px-6 sm:py-2.5 data-[state=active]:bg-indigo-500 data-[state=active]:text-white transition-all">
                                <Users className="mr-2 h-4 w-4" /> <span className="hidden sm:inline">Groups</span>
                            </TabsTrigger>
                            <TabsTrigger value="reels" className="rounded-full px-4 py-2 sm:px-6 sm:py-2.5 data-[state=active]:bg-pink-500 data-[state=active]:text-white transition-all">
                                <PlayCircle className="mr-2 h-4 w-4" /> <span className="hidden sm:inline">Reels</span>
                            </TabsTrigger>
                        </TabsList>
                    </div>

                    <TabsContent value="feed" className="max-w-2xl mx-auto space-y-6 animate-in fade-in duration-500">
                        {/* Social Composer */}
                        <Card className="border shadow-sm bg-card overflow-hidden">
                            <CardContent className="p-4">
                                <div className="flex gap-4">
                                    <Avatar className="h-12 w-12 border-2 border-background shadow-sm">
                                        <AvatarFallback className="bg-gradient-to-br from-indigo-500 to-purple-500 text-white font-bold">
                                            {user?.email?.[0].toUpperCase() || 'U'}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div className="flex-1 space-y-3">
                                        <Textarea
                                            placeholder="Start a post..."
                                            className="min-h-[80px] resize-none border-none shadow-none focus-visible:ring-0 text-lg p-0 placeholder:text-muted-foreground/50"
                                            value={newPostContent}
                                            onChange={(e) => setNewPostContent(e.target.value)}
                                        />
                                        <div className="flex items-center justify-between pt-2 border-t border-border/40">
                                            <div className="flex items-center gap-1">
                                                <Button variant="ghost" size="icon" className="text-blue-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-full h-9 w-9">
                                                    <LayoutGrid className="h-5 w-5" />
                                                </Button>
                                                <Button variant="ghost" size="icon" className="text-green-500 hover:text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 rounded-full h-9 w-9">
                                                    <PlayCircle className="h-5 w-5" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={handleAiDraft}
                                                    disabled={isGenerating}
                                                    className="rounded-full text-purple-500 hover:text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-900/20 ml-2 font-medium"
                                                >
                                                    <Sparkles className="h-4 w-4 mr-1.5" />
                                                    {isGenerating ? "Drafting..." : "AI Rewrite"}
                                                </Button>
                                            </div>
                                            <div className="flex items-center gap-3">
                                                <Select value={postType} onValueChange={(v: string) => setPostType(v as PostType)}>
                                                    <SelectTrigger className="w-[120px] border-none shadow-none bg-muted/30 h-8 rounded-full text-xs font-semibold">
                                                        <SelectValue placeholder="Anyone" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="update">Public</SelectItem>
                                                        <SelectItem value="question">Question</SelectItem>
                                                        <SelectItem value="resource">Resource</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                                <Button
                                                    onClick={handlePost}
                                                    disabled={!newPostContent.trim()}
                                                    className="rounded-full px-6 font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-none"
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
                                <Card key={post.id} className="overflow-hidden border shadow-sm hover:shadow-md transition-shadow bg-card">
                                    <div className="p-4 pb-2">
                                        <div className="flex items-start justify-between mb-2">
                                            <div className="flex gap-3">
                                                <Avatar className="h-12 w-12 cursor-pointer border border-border/50">
                                                    <AvatarFallback className="text-foreground font-semibold">
                                                        {post.userName[0].toUpperCase()}
                                                    </AvatarFallback>
                                                </Avatar>
                                                <div>
                                                    <div className="flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-2">
                                                        <h3 className="font-bold text-sm hover:underline cursor-pointer">{post.userName}</h3>
                                                        <div className="font-semibold text-base flex items-center gap-2">
                                                            <span className={`text-[10px] px-2 py-0.5 rounded-full border ${post.type === 'question' ? 'bg-orange-500/10 text-orange-500 border-orange-500/20' : post.type === 'resource' ? 'bg-green-500/10 text-green-500 border-green-500/20' : 'bg-blue-500/10 text-blue-500 border-blue-500/20'}`}>
                                                                {post.type}
                                                            </span>
                                                        </div>
                                                        <div className="text-xs text-muted-foreground">{formatDistanceToNow(post.timestamp, { addSuffix: true })}</div>
                                                    </div>
                                                </div>
                                            </div>
                                            <Button variant="ghost" size="icon" className="opacity-0 group-hover:opacity-100 transition-opacity"><Share2 className="w-4 h-4" /></Button>
                                        </div>
                                        <p className="mb-6 text-foreground/90 leading-relaxed whitespace-pre-wrap">{post.content}</p>

                                        <div className="flex items-center gap-6 pt-4 border-t border-border/50">
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className={`hover:bg-pink-500/10 hover:text-pink-500 ${post.hasLiked ? 'text-pink-500' : 'text-muted-foreground'}`}
                                                onClick={() => toggleLike(post.id, user?.uid || 'anon')}
                                            >
                                                <Heart className={`w-4 h-4 mr-2 ${post.hasLiked ? 'fill-current' : ''}`} /> {post.likes}
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="hover:bg-blue-500/10 hover:text-blue-500 text-muted-foreground"
                                                onClick={() => setActiveCommentBox(activeCommentBox === post.id ? null : post.id)}
                                            >
                                                <MessageCircle className="w-4 h-4 mr-2" /> {post.comments.length}
                                            </Button>
                                        </div>

                                        {activeCommentBox === post.id && (
                                            <div className="mt-6 pt-4 border-t border-border/50 animate-in fade-in slide-in-from-top-2">
                                                <div className="flex gap-3 mb-4">
                                                    <Avatar className="h-8 w-8">
                                                        <AvatarFallback className="bg-slate-200 dark:bg-slate-800 text-xs">U</AvatarFallback>
                                                    </Avatar>
                                                    <div className="flex-1 flex gap-2">
                                                        <Textarea
                                                            placeholder="Write a comment..."
                                                            className="min-h-[40px] h-[40px] py-2 resize-none rounded-2xl"
                                                            value={commentInputs[post.id] || ""}
                                                            onChange={(e) => setCommentInputs(prev => ({ ...prev, [post.id]: e.target.value }))}
                                                        />
                                                        <Button size="icon" className="rounded-full w-10 h-10 shrink-0" onClick={() => handleCommentSubmit(post.id)}>
                                                            <Send className="w-4 h-4" />
                                                        </Button>
                                                    </div>
                                                </div>
                                                <div className="space-y-4 pl-11">
                                                    {post.comments.map(comment => (
                                                        <div key={comment.id} className="bg-muted/30 p-3 rounded-2xl rounded-tl-none text-sm">
                                                            <div className="font-semibold text-xs mb-1 flex justify-between">
                                                                {comment.userName}
                                                                <span className="text-muted-foreground font-normal">{formatDistanceToNow(comment.timestamp)} ago</span>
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
                        {activeGroupId ? (
                            <div className="h-[80vh] border rounded-xl overflow-hidden shadow-2xl">
                                <GroupChatView />
                            </div>
                        ) : <ProjectFinder />}
                    </TabsContent>

                    <TabsContent value="groups" className="mt-0 focus-visible:outline-none">
                        {activeGroupId ? (
                            <div className="h-[80vh] border rounded-xl overflow-hidden shadow-2xl">
                                <GroupChatView />
                            </div>
                        ) : <GroupsView />}
                    </TabsContent>

                    <TabsContent value="reels" className="animate-in fade-in slide-in-from-right-8 duration-500">
                        <ReelsPlayer />
                    </TabsContent>
                </Tabs>
            </div>
        </div>
    );
}
