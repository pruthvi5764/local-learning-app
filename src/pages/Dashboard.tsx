import { useAppStore, AVAILABLE_BADGES } from "@/store/useAppStore";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { ArrowRight, Code, Layout, Atom, Footprints, Flame, Sword, Server, Database, Smartphone } from "lucide-react";
import { Link } from "react-router-dom";
import { CreatePathDialog } from "@/components/CreatePathDialog";

const iconMap: Record<string, any> = {
    Layout, Atom, Code, Footprints, Flame, Sword, Server, Database, Smartphone
};

export default function Dashboard() {
    const { categories, userProgress } = useAppStore();

    if (categories.length === 0) {
        return (
            <div className="h-full overflow-y-auto w-full p-4 md:p-8 pt-16 md:pt-8 flex flex-col items-center justify-center text-center space-y-8 animate-in fade-in zoom-in duration-500">
                <div className="space-y-4 max-w-lg">
                    <h1 className="text-4xl font-bold tracking-tight">Start Your Learning Journey</h1>
                    <p className="text-muted-foreground text-lg">
                        You don't have any learning paths yet. Tell our AI what you want to learn, and we'll build a custom roadmap for you.
                    </p>
                </div>
                <CreatePathDialog />

                <div className="grid grid-cols-3 gap-4 mt-12 opacity-50">
                    <div className="p-4 border rounded-lg bg-card/50">
                        <Code className="h-8 w-8 mx-auto mb-2 text-primary" />
                        <span className="text-xs">Programming</span>
                    </div>
                    <div className="p-4 border rounded-lg bg-card/50">
                        <Atom className="h-8 w-8 mx-auto mb-2 text-primary" />
                        <span className="text-xs">Science</span>
                    </div>
                    <div className="p-4 border rounded-lg bg-card/50">
                        <Layout className="h-8 w-8 mx-auto mb-2 text-primary" />
                        <span className="text-xs">Design</span>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="h-full overflow-y-auto p-4 md:p-8 pt-16 md:pt-8">
            <div className="mx-auto max-w-5xl space-y-8">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">Welcome back!</h1>
                        <p className="text-muted-foreground">
                            You've learned for {userProgress.minutesLearnedToday} minutes today. Keep it up!
                        </p>
                    </div>
                    <CreatePathDialog />
                </div>

                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {categories.map((category) => {
                        const Icon = iconMap[category.icon] || Code;
                        return (
                            <Link key={category.id} to={`/category/${category.id}`}>
                                <Card className="hover:bg-accent/50 transition-colors cursor-pointer h-full">
                                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                        <CardTitle className="text-sm font-medium">
                                            {category.title}
                                        </CardTitle>
                                        <Icon className="h-4 w-4 text-muted-foreground" />
                                    </CardHeader>
                                    <CardContent>
                                        <div className="text-2xl font-bold">{category.totalProgress}%</div>
                                        <Progress value={category.totalProgress} className="mt-2" />
                                        <p className="text-xs text-muted-foreground mt-2">
                                            {category.topics.length} topics
                                        </p>
                                    </CardContent>
                                </Card>
                            </Link>
                        );
                    })}
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                    <div className="rounded-lg border bg-card text-card-foreground shadow-sm p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <h3 className="text-lg font-semibold">Daily Goal</h3>
                                <p className="text-sm text-muted-foreground">
                                    {userProgress.minutesLearnedToday} / {userProgress.dailyGoalMinutes} minutes
                                </p>
                            </div>
                            <Button variant="outline">
                                Continue Learning <ArrowRight className="ml-2 h-4 w-4" />
                            </Button>
                        </div>
                        <Progress
                            value={(userProgress.minutesLearnedToday / userProgress.dailyGoalMinutes) * 100}
                            className="mt-4"
                        />
                    </div>

                    <div className="rounded-lg border bg-card text-card-foreground shadow-sm p-6">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-semibold">Your Badges</h3>
                            <span className="text-xs text-muted-foreground">{userProgress.badges.length} unlocked</span>
                        </div>
                        <div className="flex flex-wrap gap-4">
                            {AVAILABLE_BADGES.map((badge) => {
                                const isEarned = userProgress.badges.includes(badge.id);
                                const Icon = iconMap[badge.icon] || Code;

                                return (
                                    <div
                                        key={badge.id}
                                        className={`flex flex-col items-center p-3 rounded-lg border w-24 text-center transition-all ${isEarned ? 'bg-primary/10 border-primary shadow-sm' : 'opacity-40 grayscale'}`}
                                        title={badge.description}
                                    >
                                        <div className={`p-2 rounded-full mb-2 ${isEarned ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                                            <Icon className="h-5 w-5" />
                                        </div>
                                        <span className="text-xs font-medium leading-tight">{badge.name}</span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
