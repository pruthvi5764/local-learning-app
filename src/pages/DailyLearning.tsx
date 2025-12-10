import { useAppStore } from "@/store/useAppStore";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Play } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function DailyLearning() {
    const { userProgress, categories } = useAppStore();
    const navigate = useNavigate();

    // Find the first incomplete topic to recommend
    const getRecommendedTopic = () => {
        for (const category of categories) {
            for (const topic of category.topics) {
                if (topic.progress < 100) {
                    return { category, topic };
                }
            }
        }
        return null;
    };

    const recommendation = getRecommendedTopic();

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold tracking-tight">Daily Learning</h1>

            <div className="grid gap-6 md:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle>Today's Goal</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-4xl font-bold mb-2">
                            {userProgress.minutesLearnedToday} <span className="text-lg text-muted-foreground font-normal">/ {userProgress.dailyGoalMinutes} min</span>
                        </div>
                        <Progress
                            value={(userProgress.minutesLearnedToday / userProgress.dailyGoalMinutes) * 100}
                            className="h-3"
                        />
                        <p className="mt-4 text-sm text-muted-foreground">
                            You're on a {userProgress.streak} day streak! Keep it up!
                        </p>
                    </CardContent>
                </Card>

                <Card className="bg-primary text-primary-foreground">
                    <CardHeader>
                        <CardTitle>Continue Learning</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {recommendation ? (
                            <div className="space-y-4">
                                <div>
                                    <h3 className="font-semibold text-lg">{recommendation.topic.title}</h3>
                                    <p className="text-primary-foreground/80">{recommendation.category.title}</p>
                                </div>
                                <Button
                                    variant="secondary"
                                    className="w-full"
                                    onClick={() => navigate(`/category/${recommendation.category.id}/topic/${recommendation.topic.id}`)}
                                >
                                    <Play className="mr-2 h-4 w-4" /> Start Lesson
                                </Button>
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center h-full">
                                <p>All caught up! Great job!</p>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
