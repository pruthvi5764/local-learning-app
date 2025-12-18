import { useParams, Link, useNavigate } from "react-router-dom";
import { useAppStore } from "@/store/useAppStore";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, PlayCircle, Clock, ArrowLeft, Calendar, List, GraduationCap, Map, Lock, Unlock, Sparkles, Check, Loader2, Grid, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export default function CategoryView() {
    const { categoryId } = useParams();
    const navigate = useNavigate();
    const { categories, markSubTopicCompleted, removeCategory, upgradeCategory } = useAppStore();
    const [viewMode, setViewMode] = useState<'modules' | 'todolist'>('modules');
    const [isUpgrading, setIsUpgrading] = useState(false);
    const [unlockedTopics, setUnlockedTopics] = useState<Record<string, boolean>>({});

    const category = categories.find((c) => c.id === categoryId);

    const handleUnlock = (topicId: string) => {
        setUnlockedTopics(prev => ({ ...prev, [topicId]: true }));
    };

    if (!category) return <div className="p-8 text-center text-muted-foreground">Category not found</div>;

    // Calculate generic stats
    const totalModules = category.topics?.length || 0;
    const completedModules = category.topics?.filter(t => t.progress === 100).length || 0;
    const totalLessons = category.topics?.reduce((acc, topic) => acc + (topic.subtopics?.length || 0), 0) || 0;
    const completedLessons = category.topics?.reduce((acc, topic) =>
        acc + (topic.subtopics?.filter(s => s.isCompleted).length || 0), 0) || 0;

    // Flatten for To-Do List View
    const allSubTopics = category.topics?.flatMap(topic => topic.subtopics?.map(sub => ({
        ...sub,
        topicTitle: topic.title,
        topicId: topic.id
    })) || []) || [];

    const handleToggleTodo = (subTopicId: string, topicId: string) => {
        markSubTopicCompleted(category.id, topicId, subTopicId);
    };

    const projectedDate = category.projectedFinishDate
        ? new Date(category.projectedFinishDate).toLocaleDateString()
        : new Date(Date.now() + 12096e5).toLocaleDateString();

    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            {/* Enhanced Header */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary/10 via-primary/5 to-background border p-8 shadow-sm">
                <div className="relative z-10">
                    <div className="flex flex-col md:flex-row gap-6 md:items-start justify-between">
                        <div className="space-y-4 max-w-2xl">
                            <Link
                                to="/"
                                className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-primary transition-colors hover:translate-x-[-2px] duration-200"
                            >
                                <ArrowLeft className="mr-2 h-4 w-4" /> Back to Dashboard
                            </Link>

                            <div className="space-y-2">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 rounded-xl bg-primary/10 text-primary">
                                        <GraduationCap className="h-6 w-6" />
                                    </div>
                                    <h1 className="text-4xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-foreground to-foreground/70">
                                        {category.title}
                                    </h1>
                                </div>
                                <div className="flex items-center gap-2 text-muted-foreground">
                                    <Badge variant="secondary" className="bg-background/50 backdrop-blur-sm border-none shadow-sm capitalize">
                                        {category.level || 'beginner'}
                                    </Badge>
                                    <span>•</span>
                                    <span>{completedModules}/{totalModules} Modules</span>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-6 px-2 text-muted-foreground hover:text-red-400 hover:bg-red-500/10 ml-2"
                                        onClick={() => {
                                            if (confirm(`Are you sure you want to delete the "${category.title}" roadmap?`)) {
                                                removeCategory(category.id);
                                                navigate('/');
                                            }
                                        }}
                                    >
                                        <Trash2 className="h-3 w-3 mr-1.5" />
                                        Delete
                                    </Button>
                                </div>
                            </div>
                        </div>

                        {/* Smart Tracker Panel */}
                        <div className="flex gap-3">
                            <div className="p-4 rounded-2xl bg-card/50 backdrop-blur-sm border shadow-sm">
                                <div className="flex items-center gap-2 text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-1">
                                    <Clock className="h-3 w-3" /> Time Invested
                                </div>
                                <div className="text-xl font-bold font-mono">
                                    {Math.floor((category.totalTimeSpent || 0) / 60)}h {(category.totalTimeSpent || 0) % 60}m
                                </div>
                            </div>
                            <div className="p-4 rounded-2xl bg-card/50 backdrop-blur-sm border shadow-sm hidden sm:block">
                                <div className="flex items-center gap-2 text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-1">
                                    <Calendar className="h-3 w-3" /> Target Date
                                </div>
                                <div className="text-xl font-bold font-mono">
                                    {projectedDate}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Motivational Quote */}
                    {category.motivationalQuote && (
                        <div className="mt-8 p-4 rounded-xl bg-background/40 border border-primary/10 italic text-sm text-muted-foreground max-w-xl">
                            <span className="text-primary text-lg font-serif mr-2">"</span>
                            {category.motivationalQuote}
                            <span className="text-primary text-lg font-serif ml-2">"</span>
                        </div>
                    )}

                    <div className="mt-8 space-y-2">
                        <div className="flex justify-between text-sm font-medium">
                            <span className="text-primary">{category.totalProgress}% Mastery</span>
                            <span className="text-muted-foreground">{completedLessons}/{totalLessons} Lessons</span>
                        </div>
                        <Progress value={category.totalProgress} className="h-2 rounded-full" />
                    </div>
                </div>

                {/* Background Decor */}
                <div className="absolute top-0 right-0 -mt-20 -mr-20 w-80 h-80 bg-primary/5 rounded-full blur-3xl"></div>
            </div>

            {/* View Toggle */}
            <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold flex items-center gap-2">
                    {viewMode === 'modules' ? <Map className="h-5 w-5" /> : <List className="h-5 w-5" />}
                    {viewMode === 'modules' ? 'Learning Path' : 'To-Do List'}
                </h2>
                <div className="flex rounded-lg bg-muted p-1">
                    <Button
                        variant={viewMode === 'modules' ? 'default' : 'ghost'}
                        size="sm"
                        onClick={() => setViewMode('modules')}
                        className="gap-2 h-8"
                    >
                        <Grid className="h-4 w-4" /> Modules
                    </Button>
                    <Button
                        variant={viewMode === 'todolist' ? 'default' : 'ghost'}
                        size="sm"
                        onClick={() => setViewMode('todolist')}
                        className="gap-2 h-8"
                    >
                        <List className="h-4 w-4" /> To-Do List
                    </Button>
                </div>
            </div>

            {/* Modules Timeline View */}
            {viewMode === 'modules' ? (
                <div className="relative space-y-6 pl-4 md:pl-0">
                    {/* Vertical Line for Timeline Effect */}
                    <div className="absolute left-[27px] top-6 bottom-6 w-0.5 bg-border hidden md:block opacity-50"></div>

                    {category.topics.map((topic, index) => {
                        const isTechnicallyLocked = index > 0 && category.topics[index - 1].progress < 100 && topic.progress === 0;
                        const isLocked = isTechnicallyLocked && !unlockedTopics[topic.id];

                        return (
                            <div key={topic.id} id={`topic-${topic.id}`} className={`relative md:pl-16 group scroll-mt-20`}>
                                {/* Timeline Node */}
                                <div className={`
                                    absolute left-0 top-6 h-14 w-14 rounded-full border-4 hidden md:flex items-center justify-center bg-background z-10 transition-colors
                                    ${topic.progress === 100 ? 'border-primary text-primary' : isLocked ? 'border-muted text-muted-foreground' : 'border-primary/30 text-primary'}
                                `}>
                                    {topic.progress === 100 ? (
                                        <CheckCircle className="h-6 w-6" />
                                    ) : isLocked ? (
                                        <Lock className="h-5 w-5" />
                                    ) : (
                                        <span className="font-bold text-lg">{index + 1}</span>
                                    )}
                                </div>

                                <Card className={`transform transition-all duration-300 ${isLocked ? 'opacity-80 grayscale-[0.5]' : 'hover:shadow-lg hover:-translate-y-1'}`}>
                                    <CardHeader>
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <CardTitle className="flex items-center gap-2 text-xl">
                                                    {topic.title}
                                                </CardTitle>
                                                <CardDescription className="mt-1">
                                                    {topic.description}
                                                </CardDescription>
                                            </div>
                                            {topic.progress === 100 && (
                                                <Badge className="bg-green-500 hover:bg-green-600">Completed</Badge>
                                            )}
                                            {isLocked && (
                                                <Button
                                                    size="sm"
                                                    variant="secondary"
                                                    className="h-7 text-xs"
                                                    onClick={() => handleUnlock(topic.id)}
                                                >
                                                    <Unlock className="mr-1 h-3 w-3" />
                                                    Unlock
                                                </Button>
                                            )}
                                        </div>
                                    </CardHeader>
                                    <CardContent>
                                        <div className={`space-y-2 transition-all duration-500 ${isLocked ? 'blur-sm select-none pointer-events-none' : ''}`}>
                                            {topic.subtopics?.map((sub) => (
                                                <Link
                                                    key={sub.id}
                                                    to={`/category/${categoryId}/topic/${topic.id}/lesson/${sub.id}`}
                                                    className="block"
                                                >
                                                    <div className={`
                                                        flex items-center gap-4 p-3 rounded-xl border transition-all duration-200
                                                        ${sub.isCompleted
                                                            ? 'bg-green-500/5 border-green-500/20 hover:bg-green-500/10'
                                                            : 'hover:bg-muted/50 hover:border-primary/30'}
                                                    `}>
                                                        <div className={`
                                                            h-8 w-8 rounded-full flex items-center justify-center shrink-0
                                                            ${sub.isCompleted ? 'bg-green-500 text-white' : 'bg-secondary text-muted-foreground'}
                                                        `}>
                                                            {sub.isCompleted ? <Check className="h-4 w-4" /> : <PlayCircle className="h-4 w-4" />}
                                                        </div>

                                                        <div className="flex-1 min-w-0">
                                                            <div className={`font-medium truncate ${sub.isCompleted ? 'text-muted-foreground line-through' : ''}`}>
                                                                {sub.title}
                                                            </div>
                                                        </div>

                                                        <div className="flex items-center text-xs text-muted-foreground bg-secondary/50 px-2 py-1 rounded-md whitespace-nowrap">
                                                            <Clock className="mr-1 h-3 w-3" />
                                                            {sub.estimatedMinutes}m
                                                        </div>
                                                    </div>
                                                </Link>
                                            ))}
                                        </div>
                                    </CardContent>
                                </Card>
                            </div>
                        );
                    })}
                </div>
            ) : (
                <div className="space-y-4">
                    {allSubTopics.length === 0 ? (
                        <div className="text-center py-12 text-muted-foreground">
                            <List className="h-12 w-12 mx-auto mb-4 opacity-20" />
                            <p className="text-lg font-medium">No tasks found</p>
                            <p className="text-sm">Start a new module to see tasks here.</p>
                        </div>
                    ) : (
                        allSubTopics.map((sub) => (
                            <div key={sub.id} className="flex items-center gap-4 p-4 rounded-xl border bg-card/30 hover:bg-card/50 transition-colors">
                                <Button
                                    size="icon"
                                    variant={sub.isCompleted ? "default" : "outline"}
                                    className={`h-8 w-8 rounded-full ${sub.isCompleted ? 'bg-green-500 hover:bg-green-600 border-green-500' : ''}`}
                                    onClick={() => handleToggleTodo(sub.id, sub.topicId)}
                                >
                                    {sub.isCompleted && <Check className="h-4 w-4 text-white" />}
                                </Button>
                                <div className="flex-1 min-w-0">
                                    <div className={`font-medium ${sub.isCompleted ? 'line-through text-muted-foreground' : ''}`}>
                                        {sub.title}
                                    </div>
                                    <div className="text-xs text-muted-foreground flex gap-2">
                                        <Badge variant="secondary" className="text-[10px] h-5 px-1.5">{sub.estimatedMinutes} min</Badge>
                                        <span>•</span>
                                        <span>{sub.topicTitle}</span>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            )}

            {/* --- NEXT LEVEL UNLOCK --- */}
            {category.level !== 'advanced' && (
                <div className="mt-12 p-8 rounded-2xl border border-dashed border-primary/30 bg-primary/5 text-center space-y-4 animate-in fade-in zoom-in duration-700">
                    <div className="mx-auto w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                        <Sparkles className="h-8 w-8 text-primary animate-pulse" />
                    </div>
                    <h3 className="text-2xl font-bold">
                        {category.level === 'beginner' ? "Ready for Intermediate?" : "Mastery Awaits"}
                    </h3>
                    <p className="text-muted-foreground max-w-md mx-auto">
                        Want to move ahead? You can generate the {category.level === 'beginner' ? 'Intermediate' : 'Advanced'} curriculum now to continue your journey.
                    </p>
                    <Button
                        size="lg"
                        className="rounded-full px-8 h-12 text-lg font-bold shadow-xl shadow-primary/20 hover:shadow-primary/40 hover:scale-105 transition-all"
                        onClick={async () => {
                            setIsUpgrading(true);
                            await upgradeCategory(category.id);
                            setIsUpgrading(false);
                        }}
                        disabled={isUpgrading}
                    >
                        {isUpgrading ? (
                            <>
                                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                Generating Curriculum...
                            </>
                        ) : (
                            <>
                                <Unlock className="mr-2 h-5 w-5" />
                                Unlock {category.level === 'beginner' ? 'Intermediate' : 'Advanced'} Level
                            </>
                        )}
                    </Button>
                </div>
            )}
        </div>
    );
}
