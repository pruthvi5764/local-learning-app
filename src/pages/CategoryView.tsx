import { useParams, Link } from "react-router-dom";
import { useAppStore } from "@/store/useAppStore";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, Circle, PlayCircle, Clock, Rocket, Terminal, AlertCircle, BrainCircuit } from "lucide-react";

export default function CategoryView() {
    const { categoryId } = useParams();
    const { categories } = useAppStore();

    const category = categories.find(c => c.id === categoryId);

    if (!category) return <div className="p-8 text-center text-muted-foreground">Category not found</div>;

    const getIconForType = (type: string) => {
        switch (type) {
            case 'project': return <Rocket className="h-4 w-4 text-purple-500" />;
            case 'code': return <Terminal className="h-4 w-4 text-blue-500" />;
            case 'quiz': return <AlertCircle className="h-4 w-4 text-orange-500" />;
            default: return <Circle className="h-4 w-4 text-muted-foreground" />;
        }
    };

    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            {/* Enhanced Header */}
            <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-primary/10 via-primary/5 to-background border border-primary/20 p-8 shadow-lg">
                <div className="absolute inset-0 bg-grid-white/5 [mask-image:radial-gradient(white,transparent_85%)]"></div>

                <div className="relative flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                    <div className="flex items-center gap-4">
                        <div className="h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center backdrop-blur-sm shadow-inner border border-primary/10">
                            <span className="text-3xl font-bold text-primary">
                                {category.title.charAt(0)}
                            </span>
                        </div>
                        <div>
                            <h1 className="text-4xl font-bold tracking-tight bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text">
                                {category.title}
                            </h1>
                            <div className="flex items-center gap-3 mt-2 text-muted-foreground text-sm">
                                <Badge variant="outline" className="font-normal">
                                    {category.topics.length} Modules
                                </Badge>
                                <span>•</span>
                                <div className="flex items-center gap-1">
                                    <Clock className="h-3 w-3" />
                                    <span>~{category.topics.length * 2} weeks</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="w-full md:w-auto flex flex-col items-end gap-2">
                        <div className="flex items-baseline gap-2">
                            <span className="text-3xl font-bold text-primary">{category.totalProgress}%</span>
                            <span className="text-sm text-muted-foreground">Mastery</span>
                        </div>
                        <Progress value={category.totalProgress} className="w-full md:w-48 h-2" />
                    </div>
                </div>
            </div>

            {/* Modules Timeline */}
            <div className="relative space-y-6 pl-4 md:pl-0">
                {/* Vertical Line for Timeline Effect */}
                <div className="absolute left-[27px] top-6 bottom-6 w-0.5 bg-border hidden md:block opacity-50"></div>

                {category.topics.map((topic, index) => {
                    // Logic for Grand Exam Lock
                    const isGrandExamModule = topic.title.includes("Grand Final") || topic.subtopics.some(s => s.title.includes("Grand Mastery"));
                    const previousModules = category.topics.slice(0, index);
                    const isAllPreviousCompleted = previousModules.every(m => m.progress === 100);
                    const isGrandExamLocked = isGrandExamModule && !isAllPreviousCompleted;

                    // Logic for Module Mastery Quiz Lock
                    const quizSubtopic = topic.subtopics.find(s => s.type === 'quiz');
                    const nonQuizLessons = topic.subtopics.filter(s => s.type !== 'quiz');
                    const areAllLessonsCompleted = nonQuizLessons.every(l => l.isCompleted);
                    const isMasteryQuizLocked = quizSubtopic && !areAllLessonsCompleted;

                    return (
                        <div key={topic.id} className={`relative grid md:grid-cols-[60px_1fr] gap-6 group ${isGrandExamLocked ? 'opacity-60 grayscale' : ''}`}>
                            {/* Number Badge */}
                            <div className="hidden md:flex flex-col items-center">
                                <div className={`
                                w-14 h-14 rounded-full flex items-center justify-center font-bold text-lg border-4 z-10 bg-background transition-colors duration-300
                                ${topic.progress === 100
                                        ? 'border-green-500 text-green-500'
                                        : isGrandExamLocked
                                            ? 'border-muted text-muted-foreground bg-muted/20'
                                            : topic.progress > 0
                                                ? 'border-yellow-500 text-yellow-500'
                                                : 'border-muted text-muted-foreground'}
                            `}>
                                    {isGrandExamLocked ? <AlertCircle className="h-5 w-5" /> : index + 1}
                                </div>
                            </div>

                            <Link
                                to={isGrandExamLocked ? "#" : `/category/${categoryId}/topic/${topic.id}`}
                                className={`block ${isGrandExamLocked ? 'cursor-not-allowed pointer-events-none' : ''}`}
                                onClick={(e) => isGrandExamLocked && e.preventDefault()}
                            >
                                <Card className={`
                                transition-all duration-300 hover:shadow-lg hover:border-primary/40
                                ${topic.progress === 100 ? 'bg-green-50/50 dark:bg-green-950/10 border-green-200/50' : ''}
                                ${isGrandExamLocked ? 'bg-muted/10 border-dashed' : ''}
                            `}>
                                    <CardHeader className="pb-3">
                                        <div className="flex items-start justify-between">
                                            <div>
                                                <div className="flex items-center gap-2 mb-1">
                                                    <CardTitle className="text-xl flex items-center gap-2">
                                                        {topic.title}
                                                        {isGrandExamLocked && <Badge variant="outline" className="text-xs font-normal bg-muted text-muted-foreground border-muted-foreground/30">Locked 🔒</Badge>}
                                                    </CardTitle>
                                                    {topic.estimatedTime && (
                                                        <Badge variant="secondary" className="text-xs font-normal opacity-70">
                                                            {topic.estimatedTime}
                                                        </Badge>
                                                    )}
                                                </div>
                                                <CardDescription className="text-base line-clamp-2">
                                                    {isGrandExamLocked
                                                        ? "Complete all previous modules to unlock this final challenge."
                                                        : (topic.description || "Master the core concepts and build practical skills in this comprehensive module.")}
                                                </CardDescription>
                                            </div>

                                            {/* Status Icon */}
                                            <div className="shrink-0 ml-4">
                                                {topic.progress === 100 ? (
                                                    <CheckCircle className="h-6 w-6 text-green-500" />
                                                ) : topic.progress > 0 ? (
                                                    <PlayCircle className="h-6 w-6 text-yellow-500" />
                                                ) : isGrandExamLocked ? (
                                                    <div className="h-6 w-6 rounded-full border-2 border-muted-foreground/30 flex items-center justify-center">
                                                        <div className="h-1 w-1 bg-muted-foreground/50 rounded-full" />
                                                    </div>
                                                ) : (
                                                    <Circle className="h-6 w-6 text-muted-foreground/30" />
                                                )}
                                            </div>
                                        </div>
                                    </CardHeader>

                                    <CardContent>
                                        <div className="space-y-2">
                                            {/* Preview of Lessons (Max 3) */}
                                            {!isGrandExamLocked && topic.subtopics.slice(0, 3).map(sub => (
                                                <Link
                                                    key={sub.id}
                                                    to={`/category/${categoryId}/topic/${topic.id}/lesson/${sub.id}`}
                                                    className="block group"
                                                >
                                                    <div className={`
                                                    flex items-center gap-3 text-sm p-3 rounded-lg transition-all duration-200 border border-transparent
                                                    ${sub.isCompleted
                                                            ? 'bg-green-50/50 text-green-700 dark:bg-green-900/10 dark:text-green-400 font-medium hover:bg-green-100/50 dark:hover:bg-green-900/20'
                                                            : 'text-muted-foreground hover:bg-muted/80 hover:border-border/50'}
                                                `}>
                                                        {sub.isCompleted ? (
                                                            <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400 shrink-0" />
                                                        ) : (
                                                            getIconForType(sub.type)
                                                        )}
                                                        <span className="truncate">
                                                            {sub.title}
                                                        </span>
                                                        {sub.type === 'project' && (
                                                            <Badge variant="outline" className="ml-auto text-[10px] border-purple-200 text-purple-600 bg-purple-50 dark:bg-purple-900/20">
                                                                Project
                                                            </Badge>
                                                        )}
                                                    </div>
                                                </Link>
                                            ))}

                                            {/* Quiz Button Logic */}
                                            {quizSubtopic && !isGrandExamLocked && (
                                                <div className="mt-4">
                                                    {isMasteryQuizLocked ? (
                                                        <div className="group relative">
                                                            <div className="flex items-center justify-center gap-2 p-3 rounded-lg font-semibold bg-muted text-muted-foreground border border-muted cursor-not-allowed opacity-70">
                                                                <AlertCircle className="h-5 w-5" />
                                                                <span>Mastery Quiz Locked</span>
                                                            </div>
                                                            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-background/90 rounded-lg text-xs font-medium text-center p-2 border shadow-sm">
                                                                Constraint: Complete all lessons above first
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <Link
                                                            to={`/category/${categoryId}/topic/${topic.id}/lesson/${quizSubtopic.id}`}
                                                            className="block"
                                                        >
                                                            <div className={`
                                                                flex items-center justify-center gap-2 p-3 rounded-lg font-semibold transition-all shadow-sm
                                                                ${topic.progress === 100
                                                                    ? 'bg-green-100 text-green-700 border border-green-200 dark:bg-green-900/30 dark:text-green-400'
                                                                    : 'bg-primary text-primary-foreground hover:bg-primary/90 shadow-primary/20 hover:shadow-primary/40'}
                                                            `}>
                                                                {topic.progress === 100 ? (
                                                                    <>
                                                                        <CheckCircle className="h-5 w-5" />
                                                                        Module Mastered
                                                                    </>
                                                                ) : (
                                                                    <>
                                                                        <BrainCircuit className="h-5 w-5" />
                                                                        Take Mastery Quiz
                                                                    </>
                                                                )}
                                                            </div>
                                                        </Link>
                                                    )}
                                                </div>
                                            )}

                                            {!isGrandExamLocked && topic.subtopics.length > 3 && (
                                                <div className="text-xs text-muted-foreground pl-9 pt-1">
                                                    + {topic.subtopics.length - 3} more lessons
                                                </div>
                                            )}
                                        </div>
                                    </CardContent>
                                </Card>
                            </Link>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
