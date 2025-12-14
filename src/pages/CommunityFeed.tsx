import { useState, useEffect } from 'react';
import { useFeedStore } from '@/store/useFeedStore';
import { useAppStore } from '@/store/useAppStore';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Heart, MessageCircle, Share2, Send, Sparkles, LayoutGrid, PlayCircle, ThumbsUp, Rocket, Users } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import type { PostType } from '@/types';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProjectFinder } from '@/components/community/ProjectFinder';
import { GroupsView } from '@/components/community/GroupsView';
import { GroupChatView } from "@/components/community/GroupChatView";
import { ReelsPlayer } from '@/components/community/ReelsPlayer';
import { generateLearningUpdate } from '@/lib/ai-service';
import { useCommunityStore } from '@/store/useCommunityStore';

export default function CommunityFeed() {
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
    const [activeTab, setActiveTab] = useState("feed");

    // Auto-switch to groups tab when a group is selected (e.g. from ProjectFinder)
    useEffect(() => {
        if (activeGroupId) {
            setActiveTab("groups");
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
            {/* Glassmorphic Hero Header */}
            <div className="relative py-12 px-4 mb-8 overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10 backdrop-blur-3xl" />
                <div className="absolute inset-0 bg-grid-white/5 mask-[radial-gradient(ellipse_at_center,black,transparent)]" />

                <div className="container max-w-5xl mx-auto relative z-10 text-center space-y-4">
                    <h1 className="text-4xl md:text-6xl font-black tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-primary via-purple-500 to-pink-600 animate-in fade-in slide-in-from-bottom-4 duration-700">
                        Global Developer Hub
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
                        setActiveTab(val);
                        if (val !== 'groups') {
                            useCommunityStore.getState().setActiveGroup(null);
                        }
                    }}
                    className="w-full space-y-8"
                >
                    {/* Floating Navigation Tabs */}
                    <div className="sticky top-4 z-40 flex justify-center pb-4">
                        <TabsList className="h-14 p-1bg-background/80 backdrop-blur-md border shadow-lg rounded-full px-2 gap-2">
                            <TabsTrigger value="feed" className="rounded-full px-6 py-2.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-all">
                                <LayoutGrid className="mr-2 h-4 w-4" /> Global Feed
                            </TabsTrigger>
                            <TabsTrigger value="projects" className="rounded-full px-6 py-2.5 data-[state=active]:bg-indigo-500 data-[state=active]:text-white transition-all">
                                <Rocket className="mr-2 h-4 w-4" /> Find Squads
                            </TabsTrigger>
                            <TabsTrigger value="groups" className="rounded-full px-6 py-2.5 data-[state=active]:bg-blue-500 data-[state=active]:text-white transition-all">
                                <Users className="mr-2 h-4 w-4" /> Study Groups
                            </TabsTrigger>
                            <TabsTrigger value="reels" className="rounded-full px-6 py-2.5 data-[state=active]:bg-pink-500 data-[state=active]:text-white transition-all">
                                <PlayCircle className="mr-2 h-4 w-4" /> Learning Reels
                            </TabsTrigger>
                        </TabsList>
                    </div>

                    <TabsContent value="feed" className="max-w-2xl mx-auto space-y-6 animate-in fade-in duration-500">
                        {/* Social Composer (Twitter/LinkedIn Style) */}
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

                                        {/* Media / Actions Row */}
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
                                                        <SelectItem value="learning_milestone">Milestone</SelectItem>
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

                        {/* Feed Items (LinkedIn/Twitter Hybrid) */}
                        <div className="space-y-4">
                            {posts.map((post) => (
                                <Card key={post.id} className="overflow-hidden border shadow-sm hover:shadow-md transition-shadow bg-card">
                                    <div className="p-4 pb-2">
                                        {/* Header */}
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
                                                        <span className="text-muted-foreground hidden sm:inline">•</span>
                                                        <span className="text-xs text-muted-foreground">{formatDistanceToNow(post.timestamp, { addSuffix: true })}</span>
                                                    </div>
                                                    <p className="text-xs text-muted-foreground">Full Stack Developer @ Local App</p>
                                                </div>
                                            </div>

                                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground">
                                                <div className="flex gap-0.5">
                                                    <div className="w-1 h-1 rounded-full bg-current" />
                                                    <div className="w-1 h-1 rounded-full bg-current" />
                                                    <div className="w-1 h-1 rounded-full bg-current" />
                                                </div>
                                            </Button>
                                        </div>

                                        {/* Content */}
                                        <div className="pl-[60px] pr-2">
                                            <p className="text-sm leading-relaxed whitespace-pre-wrap mb-3 text-foreground/90">
                                                {post.content}
                                            </p>
                                            {post.topicTag && (
                                                <span className="inline-block text-blue-600 hover:underline cursor-pointer text-sm mb-3">#{post.topicTag}</span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Stats (LinkedIn Style) */}
                                    <div className="px-4 py-2 border-t border-border/40 flex items-center justify-between text-xs text-muted-foreground">
                                        <div className="flex items-center gap-1 hover:text-blue-600 cursor-pointer">
                                            <div className="flex -space-x-1">
                                                <div className="w-4 h-4 rounded-full bg-blue-500 flex items-center justify-center ring-2 ring-background">
                                                    <ThumbsUp className="h-2 w-2 text-white fill-current" />
                                                </div>
                                                <div className="w-4 h-4 rounded-full bg-red-500 flex items-center justify-center ring-2 ring-background">
                                                    <Heart className="h-2 w-2 text-white fill-current" />
                                                </div>
                                            </div>
                                            <span className="ml-1">{post.likes}</span>
                                        </div>
                                        <div className="hover:underline cursor-pointer">
                                            {post.comments.length} comments • 4 reposts
                                        </div>
                                    </div>

                                    {/* Action Buttons (Twitter x LinkedIn) */}
                                    <div className="px-2 py-1 flex items-center justify-between border-t border-border/40">
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => toggleLike(post.id, user?.uid || '')}
                                            className={`flex-1 gap-2 rounded-md hover:bg-muted/50 ${post.hasLiked ? 'text-blue-600' : 'text-muted-foreground'}`}
                                        >
                                            <ThumbsUp className={`h-4 w-4 ${post.hasLiked ? 'fill-current' : ''}`} />
                                            <span className="hidden sm:inline font-medium">Like</span>
                                        </Button>

                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => setActiveCommentBox(activeCommentBox === post.id ? null : post.id)}
                                            className="flex-1 gap-2 rounded-md hover:bg-muted/50 text-muted-foreground"
                                        >
                                            <MessageCircle className="h-4 w-4" />
                                            <span className="hidden sm:inline font-medium">Comment</span>
                                        </Button>

                                        <Button variant="ghost" size="sm" className="flex-1 gap-2 rounded-md hover:bg-muted/50 text-muted-foreground">
                                            <Share2 className="h-4 w-4" />
                                            <span className="hidden sm:inline font-medium">Repost</span>
                                        </Button>

                                        <Button variant="ghost" size="sm" className="flex-1 gap-2 rounded-md hover:bg-muted/50 text-muted-foreground">
                                            <Send className="h-4 w-4" />
                                            <span className="hidden sm:inline font-medium">Send</span>
                                        </Button>
                                    </div>

                                    {/* Comments Section */}
                                    {(activeCommentBox === post.id || post.comments.length > 0) && (
                                        <div className="bg-muted/5 p-4 space-y-4 border-t border-border/40">
                                            {activeCommentBox === post.id && (
                                                <div className="flex gap-3">
                                                    <Avatar className="h-8 w-8">
                                                        <AvatarFallback>{user?.email?.[0].toUpperCase()}</AvatarFallback>
                                                    </Avatar>
                                                    <div className="flex-1 space-y-2">
                                                        <Textarea
                                                            placeholder="Add a comment..."
                                                            className="min-h-[60px] py-3 text-sm rounded-xl resize-none bg-background shadow-sm"
                                                            value={commentInputs[post.id] || ""}
                                                            onChange={(e) => setCommentInputs(prev => ({ ...prev, [post.id]: e.target.value }))}
                                                        />
                                                        <div className="flex justify-end">
                                                            <Button size="sm" onClick={() => handleCommentSubmit(post.id)} className="rounded-full px-4 h-8 bg-blue-600 hover:bg-blue-700 text-white">
                                                                Post
                                                            </Button>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}
                                            {post.comments.map(c => (
                                                <div key={c.id} className="flex gap-3">
                                                    <Avatar className="h-8 w-8">
                                                        <AvatarFallback>{c.userName[0]}</AvatarFallback>
                                                    </Avatar>
                                                    <div className="flex-1">
                                                        <div className="bg-background border rounded-tr-2xl rounded-br-2xl rounded-bl-2xl p-3 shadow-sm">
                                                            <div className="flex justify-between items-start mb-1">
                                                                <span className="font-bold text-xs hover:underline cursor-pointer">{c.userName}</span>
                                                                <span className="text-[10px] text-muted-foreground">2h</span>
                                                            </div>
                                                            <p className="text-sm text-foreground/90">{c.content}</p>
                                                        </div>
                                                        <div className="flex gap-4 mt-1 pl-2 text-xs text-muted-foreground font-medium">
                                                            <span className="hover:text-foreground cursor-pointer">Like</span>
                                                            <span className="hover:text-foreground cursor-pointer">Reply</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </Card>
                            ))}
                        </div>
                    </TabsContent>

                    <TabsContent value="projects" className="animate-in fade-in slide-in-from-right-8 duration-500">
                        <ProjectFinder />
                    </TabsContent>

                    <TabsContent value="groups" className="mt-0 focus-visible:outline-none">
                        {activeGroupId ? <GroupChatView /> : <GroupsView />}
                    </TabsContent>

                    <TabsContent value="reels" className="animate-in fade-in slide-in-from-right-8 duration-500">
                        <ReelsPlayer />
                    </TabsContent>
                </Tabs>
            </div>
        </div>
    );
}
