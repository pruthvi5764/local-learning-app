import { useParams, Link } from "react-router-dom";
import { useAppStore } from "@/store/useAppStore";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { CheckCircle, Circle, PlayCircle } from "lucide-react";

export default function CategoryView() {
    const { categoryId } = useParams();
    const { categories } = useAppStore();

    const category = categories.find(c => c.id === categoryId);

    if (!category) return <div>Category not found</div>;

    return (
        <div className="space-y-6">
            {/* Enhanced Header */}
            <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-primary/10 via-primary/5 to-background border border-primary/20 p-8 shadow-lg">
                {/* Decorative Background Pattern */}
                <div className="absolute inset-0 bg-grid-white/5 [mask-image:radial-gradient(white,transparent_85%)]"></div>

                <div className="relative flex items-center justify-between">
                    <div className="space-y-2">
                        <div className="flex items-center gap-3">
                            <div className="h-12 w-12 rounded-lg bg-primary/20 flex items-center justify-center backdrop-blur-sm">
                                <span className="text-2xl font-bold text-primary">
                                    {category.title.charAt(0)}
                                </span>
                            </div>
                            <div>
                                <h1 className="text-4xl font-bold tracking-tight bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text">
                                    {category.title}
                                </h1>
                                <p className="text-sm text-muted-foreground mt-1">
                                    {category.topics.length} topics • {category.totalProgress}% complete
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-col items-end gap-2">
                        <div className="text-right">
                            <div className="text-3xl font-bold text-primary">
                                {category.totalProgress}%
                            </div>
                            <p className="text-xs text-muted-foreground">Completed</p>
                        </div>
                        <Progress value={category.totalProgress} className="w-48 h-2" />
                    </div>
                </div>
            </div>

            {/* Topics List */}
            <div className="grid gap-3">
                {category.topics.map((topic, index) => (
                    <Link key={topic.id} to={`/category/${categoryId}/topic/${topic.id}`}>
                        <Card className="group hover:shadow-lg hover:border-primary/30 transition-all duration-300 cursor-pointer overflow-hidden">
                            <CardHeader className="flex flex-row items-center gap-4 p-5">
                                <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 group-hover:from-primary/30 group-hover:to-primary/20 transition-colors font-bold text-primary shadow-sm">
                                    {index + 1}
                                </div>
                                <div className="flex-1">
                                    <CardTitle className="text-lg group-hover:text-primary transition-colors">
                                        {topic.title}
                                    </CardTitle>
                                    <CardDescription className="flex items-center gap-2 mt-1">
                                        <span>{topic.subtopics.length} subtopics</span>
                                        {topic.progress > 0 && topic.progress < 100 && (
                                            <span className="text-xs px-2 py-0.5 rounded-full bg-yellow-500/10 text-yellow-600 dark:text-yellow-400">
                                                In Progress
                                            </span>
                                        )}
                                    </CardDescription>
                                </div>
                                {topic.progress === 100 ? (
                                    <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
                                        <CheckCircle className="h-6 w-6" />
                                        <span className="text-sm font-medium">Complete</span>
                                    </div>
                                ) : topic.progress > 0 ? (
                                    <div className="flex items-center gap-2 text-yellow-600 dark:text-yellow-400">
                                        <div className="text-right">
                                            <div className="text-sm font-bold">{topic.progress}%</div>
                                        </div>
                                        <PlayCircle className="h-6 w-6" />
                                    </div>
                                ) : (
                                    <div className="flex items-center gap-2 text-muted-foreground">
                                        <Circle className="h-6 w-6" />
                                        <span className="text-sm">Start</span>
                                    </div>
                                )}
                            </CardHeader>
                        </Card>
                    </Link>
                ))}
            </div>
        </div>
    );
}
