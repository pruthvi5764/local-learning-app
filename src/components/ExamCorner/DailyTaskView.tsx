import { useState } from 'react';
import { CheckCircle2, Circle, Clock, AlertCircle } from 'lucide-react';
import type { DailyExecutionView, DailyTask } from '@/types/examTypes';

interface DailyTaskViewProps {
    dailyView: DailyExecutionView;
    onTaskComplete: (taskId: string, timeSpent: number) => void;
    onFatigueReport: (level: 'low' | 'medium' | 'high') => void;
}

export function DailyTaskView({ dailyView, onTaskComplete, onFatigueReport }: DailyTaskViewProps) {
    const [completedTasks, setCompletedTasks] = useState<Set<string>>(new Set());
    const [showFatiguePrompt, setShowFatiguePrompt] = useState(false);

    const handleTaskToggle = (task: DailyTask) => {
        const newCompleted = new Set(completedTasks);

        if (completedTasks.has(task.id)) {
            newCompleted.delete(task.id);
        } else {
            newCompleted.add(task.id);
            // Record completion with estimated time
            onTaskComplete(task.id, task.estimatedMinutes);
        }

        setCompletedTasks(newCompleted);
    };

    const requiredTasks = dailyView.tasks.filter(t => !t.isOptional);
    const optionalTasks = dailyView.tasks.filter(t => t.isOptional);
    const completedCount = Array.from(completedTasks).filter(id =>
        requiredTasks.some(t => t.id === id)
    ).length;

    return (
        <div className="max-w-3xl mx-auto p-6 space-y-6">
            {/* Header */}
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-6 border border-blue-200">
                <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                        <h2 className="text-2xl font-semibold text-gray-900 mb-2">
                            Today's Focus
                        </h2>
                        <p className="text-lg text-gray-700">
                            {dailyView.todaysFocus}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-6 text-sm text-gray-600">
                    <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4" />
                        <span>~{dailyView.estimatedTotalMinutes} minutes</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="font-medium">Phase {dailyView.currentPhase.phaseNumber}:</span>
                        <span>{dailyView.currentPhase.phaseName}</span>
                    </div>
                </div>
            </div>

            {/* Supportive Message */}
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <p className="text-sm text-green-900 flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 mt-0.5 flex-shrink-0" />
                    <span>{dailyView.supportiveMessage}</span>
                </p>
            </div>

            {/* Required Tasks */}
            <div>
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-gray-900">
                        Today's Tasks
                    </h3>
                    <span className="text-sm text-gray-600">
                        {completedCount} of {requiredTasks.length} completed
                    </span>
                </div>

                <div className="space-y-3">
                    {requiredTasks.map((task) => (
                        <TaskCard
                            key={task.id}
                            task={task}
                            isCompleted={completedTasks.has(task.id)}
                            onToggle={() => handleTaskToggle(task)}
                        />
                    ))}
                </div>
            </div>

            {/* Optional Tasks */}
            {optionalTasks.length > 0 && (
                <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">
                        Optional (If You Have Energy)
                    </h3>
                    <div className="space-y-3">
                        {optionalTasks.map((task) => (
                            <TaskCard
                                key={task.id}
                                task={task}
                                isCompleted={completedTasks.has(task.id)}
                                onToggle={() => handleTaskToggle(task)}
                                isOptional
                            />
                        ))}
                    </div>
                </div>
            )}

            {/* Fatigue Check */}
            <div className="border-t border-gray-200 pt-6">
                {!showFatiguePrompt ? (
                    <button
                        onClick={() => setShowFatiguePrompt(true)}
                        className="text-sm text-gray-600 hover:text-gray-900 transition-colors flex items-center gap-2"
                    >
                        <AlertCircle className="w-4 h-4" />
                        <span>Feeling tired? Let us know</span>
                    </button>
                ) : (
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                        <p className="text-sm font-medium text-yellow-900 mb-3">
                            How are you feeling today?
                        </p>
                        <div className="flex gap-2">
                            <button
                                onClick={() => {
                                    onFatigueReport('low');
                                    setShowFatiguePrompt(false);
                                }}
                                className="px-4 py-2 bg-white border border-yellow-300 rounded-lg text-sm text-yellow-900 hover:bg-yellow-100 transition-colors"
                            >
                                Good
                            </button>
                            <button
                                onClick={() => {
                                    onFatigueReport('medium');
                                    setShowFatiguePrompt(false);
                                }}
                                className="px-4 py-2 bg-white border border-yellow-300 rounded-lg text-sm text-yellow-900 hover:bg-yellow-100 transition-colors"
                            >
                                A bit tired
                            </button>
                            <button
                                onClick={() => {
                                    onFatigueReport('high');
                                    setShowFatiguePrompt(false);
                                }}
                                className="px-4 py-2 bg-white border border-yellow-300 rounded-lg text-sm text-yellow-900 hover:bg-yellow-100 transition-colors"
                            >
                                Very tired
                            </button>
                        </div>
                        <button
                            onClick={() => setShowFatiguePrompt(false)}
                            className="mt-2 text-xs text-yellow-700 hover:text-yellow-900"
                        >
                            Cancel
                        </button>
                    </div>
                )}
            </div>

            {/* No Pressure Footer */}
            <div className="text-center text-sm text-gray-500 pt-4">
                <p>These are suggestions, not requirements. Do what feels right for today.</p>
            </div>
        </div>
    );
}

// Task Card Component
interface TaskCardProps {
    task: DailyTask;
    isCompleted: boolean;
    onToggle: () => void;
    isOptional?: boolean;
}

import { TASK_TYPE_CONFIG } from '@/types/examTypes';

function TaskCard({ task, isCompleted, onToggle, isOptional = false }: TaskCardProps) {
    const config = TASK_TYPE_CONFIG[task.type];

    return (
        <button
            onClick={onToggle}
            className={`w-full text-left p-4 rounded-lg border-2 transition-all ${isCompleted
                ? 'bg-gray-50 border-gray-300 opacity-60'
                : `${config.colorClass} ${config.borderColorClass} ${config.textColorClass}`
                } ${isOptional ? 'border-dashed' : ''}`}
        >
            <div className="flex items-start gap-3">
                <div className="mt-0.5">
                    {isCompleted ? (
                        <CheckCircle2 className="w-5 h-5 text-green-600" />
                    ) : (
                        <Circle className="w-5 h-5 text-gray-400" />
                    )}
                </div>

                <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-medium uppercase tracking-wide">
                            {config.label}
                        </span>
                        {isOptional && (
                            <span className="text-xs text-gray-500 italic">
                                (Optional)
                            </span>
                        )}
                    </div>

                    <p className={`text-sm font-medium ${isCompleted ? 'line-through text-gray-500' : ''}`}>
                        {task.description}
                    </p>

                    <div className="flex items-center gap-3 mt-2">
                        <div className="flex items-center gap-1.5 text-xs text-gray-500">
                            <Clock className="w-3 h-3" />
                            <span>~{task.estimatedMinutes} min</span>
                        </div>
                        {task.forensicReason && (
                            <div className="flex items-center gap-1.5">
                                <span className="text-[10px] uppercase tracking-wider font-bold text-indigo-500 bg-indigo-50 px-1.5 py-0.5 rounded">
                                    {task.forensicReason}
                                </span>
                                {task.evidenceScore !== undefined && task.evidenceScore > 0 && (
                                    <span className="text-[10px] text-gray-400 font-medium">
                                        • {task.evidenceScore} evidence points
                                    </span>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </button>
    );
}
