// Daily Task View
// Calm, simple UI - student only sees "Today's Task"

import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useExamStore } from '@/store/useExamStore';
import { generateMasterPlan } from '@/lib/masterPlan';
import { generateDailyTask, type DailyTask, type TaskProgress } from '@/lib/dailyTaskEngine';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
    BookOpen,
    Brain,
    Target,
    CheckCircle2,
    Clock,
    Calendar,
    ArrowRight,
    Sparkles
} from 'lucide-react';
import { format } from 'date-fns';

export default function DailyTaskView() {
    const { examId } = useParams<{ examId: string }>();
    const navigate = useNavigate();
    const { getExam } = useExamStore();
    const exam = getExam(examId!);

    const [dailyTask, setDailyTask] = useState<DailyTask | null>(null);
    const [loading, setLoading] = useState(true);

    // Mock progress (TODO: Load from storage)
    const [progress] = useState<TaskProgress>({
        examId: examId!,
        completedTasks: [],
        currentWeek: 1,
        currentPhase: 'foundation',
        topicProgress: new Map(),
        lastActivityDate: new Date()
    });

    useEffect(() => {
        if (exam && exam.isConfirmed) {
            // Generate master plan
            const masterPlan = generateMasterPlan(exam, 'full-time', 'medium');

            // Generate today's task
            const task = generateDailyTask(exam, masterPlan, new Date(), progress);
            setDailyTask(task);
            setLoading(false);
        }
    }, [exam]);

    if (!exam || !exam.isConfirmed) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-6 flex items-center justify-center">
                <p className="text-white">Please complete exam setup first</p>
            </div>
        );
    }

    if (loading || !dailyTask) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-6 flex items-center justify-center">
                <p className="text-white">Preparing today's tasks...</p>
            </div>
        );
    }

    const handleStartLesson = (topicName: string) => {
        // Navigate to lesson view
        // TODO: Create proper lesson from topic
        console.log('Start lesson:', topicName);
    };

    const handleStartQuiz = () => {
        // Navigate to quiz
        console.log('Start quiz');
    };

    return (
        <div 
            className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 px-6"
            style={{ paddingTop: 'calc(1.5rem + var(--safe-area-inset-top))' }}
        >
            <div className="max-w-4xl mx-auto">
                {/* Header */}
                <div className="mb-8">
                    <div className="flex items-center justify-between mb-2">
                        <h1 className="text-3xl font-bold text-white">
                            Today's Focus
                        </h1>
                        <Badge variant="outline" className="bg-blue-500/10 text-blue-400 border-blue-500/20">
                            Week {dailyTask.weekNumber}
                        </Badge>
                    </div>
                    <p className="text-slate-400">
                        {format(dailyTask.date, 'EEEE, MMMM d, yyyy')}
                    </p>
                </div>

                {/* Estimated Time */}
                <Card className="p-4 bg-white/5 border-white/10 mb-6">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <Clock className="h-5 w-5 text-blue-400" />
                            <div>
                                <p className="text-sm font-medium text-white">Estimated Time</p>
                                <p className="text-xs text-slate-400">For today's tasks</p>
                            </div>
                        </div>
                        <div className="text-2xl font-bold text-blue-400">
                            {dailyTask.estimatedTime} min
                        </div>
                    </div>
                </Card>

                {/* Lessons */}
                {dailyTask.tasks.lessons.length > 0 && (
                    <div className="mb-6">
                        <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                            <BookOpen className="h-5 w-5 text-purple-400" />
                            Lessons
                        </h2>

                        <div className="space-y-3">
                            {dailyTask.tasks.lessons.map((lesson, index) => (
                                <Card key={index} className="p-5 bg-white/5 border-white/10 hover:bg-white/10 transition-all">
                                    <div className="flex items-start justify-between">
                                        <div className="flex-1">
                                            <div className="flex items-center gap-2 mb-2">
                                                <h3 className="text-lg font-medium text-white">{lesson.topicName}</h3>
                                                {lesson.type === 'new' && (
                                                    <Badge className="bg-green-500/10 text-green-400 border-green-500/20 text-xs">
                                                        New
                                                    </Badge>
                                                )}
                                                {lesson.type === 'revision' && (
                                                    <Badge className="bg-yellow-500/10 text-yellow-400 border-yellow-500/20 text-xs">
                                                        Revision
                                                    </Badge>
                                                )}
                                            </div>
                                            <div className="flex items-center gap-2 text-sm text-slate-400">
                                                <Clock className="h-4 w-4" />
                                                {lesson.estimatedTime} minutes
                                            </div>
                                        </div>

                                        <Button onClick={() => handleStartLesson(lesson.topicName)}>
                                            Start
                                            <ArrowRight className="h-4 w-4 ml-2" />
                                        </Button>
                                    </div>
                                </Card>
                            ))}
                        </div>
                    </div>
                )}

                {/* Core Recall */}
                {dailyTask.tasks.coreRecall.length > 0 && (
                    <div className="mb-6">
                        <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                            <Brain className="h-5 w-5 text-blue-400" />
                            Core Recall
                            <Badge variant="outline" className="text-xs bg-orange-500/10 text-orange-400 border-orange-500/20">
                                Mandatory
                            </Badge>
                        </h2>

                        <div className="space-y-3">
                            {dailyTask.tasks.coreRecall.map((recall, index) => (
                                <Card key={index} className="p-5 bg-white/5 border-white/10">
                                    <h3 className="text-sm font-medium text-white mb-2">{recall.topicName}</h3>
                                    <ul className="space-y-1">
                                        {recall.items.map((item, i) => (
                                            <li key={i} className="text-sm text-slate-300 flex items-start gap-2">
                                                <span className="text-blue-400 mt-1">•</span>
                                                {item}
                                            </li>
                                        ))}
                                    </ul>
                                </Card>
                            ))}
                        </div>
                    </div>
                )}

                {/* Practice */}
                {dailyTask.tasks.practice && (
                    <div className="mb-6">
                        <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                            <Target className="h-5 w-5 text-green-400" />
                            Practice
                        </h2>

                        <Card className="p-5 bg-white/5 border-white/10">
                            <div className="flex items-start justify-between">
                                <div>
                                    <p className="text-white font-medium mb-2">
                                        {dailyTask.tasks.practice.questionCount} Questions
                                    </p>
                                    <div className="flex items-center gap-2">
                                        <Badge variant="outline" className="text-xs">
                                            {dailyTask.tasks.practice.difficulty}
                                        </Badge>
                                        <Badge variant="outline" className="text-xs">
                                            {dailyTask.tasks.practice.type}
                                        </Badge>
                                    </div>
                                </div>

                                <Button variant="outline">
                                    Start Practice
                                </Button>
                            </div>
                        </Card>
                    </div>
                )}

                {/* Revision */}
                {dailyTask.tasks.revision && (
                    <div className="mb-6">
                        <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                            <Sparkles className="h-5 w-5 text-yellow-400" />
                            Revision
                        </h2>

                        <Card className="p-5 bg-yellow-500/5 border-yellow-500/20">
                            <p className="text-sm text-yellow-300 mb-3">
                                {dailyTask.tasks.revision.reason === 'weak-performance' &&
                                    'Quick revision to strengthen understanding'}
                                {dailyTask.tasks.revision.reason === 'scheduled' &&
                                    'Scheduled revision to reinforce concepts'}
                                {dailyTask.tasks.revision.reason === 'exam-proximity' &&
                                    'Final revision before exam'}
                            </p>
                            <div className="flex items-center gap-2 text-sm text-slate-400">
                                <Clock className="h-4 w-4" />
                                {dailyTask.tasks.revision.estimatedTime} minutes
                            </div>
                        </Card>
                    </div>
                )}

                {/* Quiz */}
                {dailyTask.tasks.quiz && (
                    <div className="mb-6">
                        <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                            <CheckCircle2 className="h-5 w-5 text-green-400" />
                            Quiz Checkpoint
                        </h2>

                        <Card className="p-5 bg-green-500/5 border-green-500/20">
                            <div className="flex items-start justify-between">
                                <div>
                                    <p className="text-white font-medium mb-2">
                                        Weekly Quiz - {dailyTask.tasks.quiz.questionCount} Questions
                                    </p>
                                    <p className="text-sm text-slate-400">
                                        Test your understanding of this week's topics
                                    </p>
                                </div>

                                <Button
                                    onClick={handleStartQuiz}
                                    className="bg-green-600 hover:bg-green-700"
                                >
                                    Take Quiz
                                </Button>
                            </div>
                        </Card>
                    </div>
                )}

                {/* Encouragement */}
                <Card className="p-6 bg-blue-500/5 border-blue-500/20 text-center">
                    <p className="text-slate-300">
                        {dailyTask.estimatedTime < 60 && "Light day today - take your time and focus on quality."}
                        {dailyTask.estimatedTime >= 60 && dailyTask.estimatedTime < 120 && "Steady progress - you're on track!"}
                        {dailyTask.estimatedTime >= 120 && "Focused effort today - remember to take breaks."}
                    </p>
                </Card>
            </div>
        </div>
    );
}
