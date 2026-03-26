import React, { useState } from 'react';
import { X } from 'lucide-react';
import type { StudentInput } from '@/types/examTypes';

interface StudentInputDialogProps {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (input: StudentInput) => void;
    examName: string;
}

export function StudentInputDialog({ isOpen, onClose, onSubmit, examName }: StudentInputDialogProps) {
    // State for all mandatory fields (no defaults - force explicit choice)
    const [availableDaysPerWeek, setAvailableDaysPerWeek] = useState<number | null>(null);
    const [dailyTimeMin, setDailyTimeMin] = useState<number | null>(null);
    const [dailyTimeMax, setDailyTimeMax] = useState<number | null>(null);
    const [pacePreference, setPacePreference] = useState<'slow' | 'medium' | 'fast' | null>(null);
    const [stressTolerance, setStressTolerance] = useState<'low' | 'medium' | 'high' | null>(null);
    const [goalFraming, setGoalFraming] = useState<'exam-certainty' | 'rank-optimization' | null>(null);

    const [errors, setErrors] = useState<string[]>([]);

    if (!isOpen) return null;

    const handleSubmit = () => {
        const newErrors: string[] = [];

        // Validate all fields are filled
        if (availableDaysPerWeek === null) newErrors.push('Please select available days per week');
        if (dailyTimeMin === null) newErrors.push('Please set minimum daily time');
        if (dailyTimeMax === null) newErrors.push('Please set maximum daily time');
        if (!pacePreference) newErrors.push('Please select pace preference');
        if (!stressTolerance) newErrors.push('Please select stress tolerance');
        if (!goalFraming) newErrors.push('Please select goal framing');

        // Validate time range
        if (dailyTimeMin !== null && dailyTimeMax !== null && dailyTimeMin > dailyTimeMax) {
            newErrors.push('Minimum time cannot be greater than maximum time');
        }

        if (newErrors.length > 0) {
            setErrors(newErrors);
            return;
        }

        // All validated - submit
        const input: StudentInput = {
            availableDaysPerWeek: availableDaysPerWeek!,
            dailyTimeRange: {
                min: dailyTimeMin!,
                max: dailyTimeMax!
            },
            pacePreference: pacePreference!,
            stressTolerance: stressTolerance!,
            goalFraming: goalFraming!
        };

        onSubmit(input);
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                {/* Header */}
                <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
                    <div>
                        <h2 className="text-xl font-semibold text-gray-900">
                            Create Preparation Plan
                        </h2>
                        <p className="text-sm text-gray-600 mt-1">
                            {examName}
                        </p>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-gray-400 hover:text-gray-600 transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Content */}
                <div className="px-6 py-6 space-y-6">
                    {/* Intro */}
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <p className="text-sm text-blue-900">
                            This information helps create a realistic, calm preparation journey tailored to your situation.
                            <span className="block mt-2 font-medium">
                                There are no "right" answers — only honest ones.
                            </span>
                        </p>
                    </div>

                    {/* Errors */}
                    {errors.length > 0 && (
                        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                            <p className="text-sm font-medium text-red-900 mb-2">Please complete all fields:</p>
                            <ul className="text-sm text-red-800 list-disc list-inside space-y-1">
                                {errors.map((error, i) => (
                                    <li key={i}>{error}</li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {/* Field 1: Available Days Per Week */}
                    <div>
                        <label className="block text-sm font-medium text-gray-900 mb-2">
                            How many days per week can you study?
                        </label>
                        <p className="text-xs text-gray-600 mb-3">
                            Be realistic — consistency matters more than daily maximums
                        </p>
                        <div className="flex gap-2">
                            {[1, 2, 3, 4, 5, 6, 7].map(days => (
                                <button
                                    key={days}
                                    onClick={() => setAvailableDaysPerWeek(days)}
                                    className={`px-4 py-2 rounded-lg border-2 transition-all ${availableDaysPerWeek === days
                                            ? 'border-blue-500 bg-blue-50 text-blue-900'
                                            : 'border-gray-200 hover:border-gray-300 text-gray-700'
                                        }`}
                                >
                                    {days}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Field 2: Daily Time Range */}
                    <div>
                        <label className="block text-sm font-medium text-gray-900 mb-2">
                            Daily study time range (minutes)
                        </label>
                        <p className="text-xs text-gray-600 mb-3">
                            Set a flexible range — some days will be shorter, others longer
                        </p>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs text-gray-600 mb-1">Minimum</label>
                                <input
                                    type="number"
                                    min="15"
                                    max="480"
                                    step="15"
                                    value={dailyTimeMin ?? ''}
                                    onChange={(e) => setDailyTimeMin(e.target.value ? parseInt(e.target.value) : null)}
                                    placeholder="e.g., 60"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                />
                            </div>
                            <div>
                                <label className="block text-xs text-gray-600 mb-1">Maximum</label>
                                <input
                                    type="number"
                                    min="15"
                                    max="480"
                                    step="15"
                                    value={dailyTimeMax ?? ''}
                                    onChange={(e) => setDailyTimeMax(e.target.value ? parseInt(e.target.value) : null)}
                                    placeholder="e.g., 180"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Field 3: Pace Preference */}
                    <div>
                        <label className="block text-sm font-medium text-gray-900 mb-2">
                            Preferred learning pace
                        </label>
                        <p className="text-xs text-gray-600 mb-3">
                            This affects how the plan is structured, not what you learn
                        </p>
                        <div className="space-y-2">
                            {[
                                { value: 'slow' as const, label: 'Slow', desc: 'More time for understanding, less pressure' },
                                { value: 'medium' as const, label: 'Medium', desc: 'Balanced approach with flexibility' },
                                { value: 'fast' as const, label: 'Fast', desc: 'Ambitious pace with monitoring' }
                            ].map(option => (
                                <button
                                    key={option.value}
                                    onClick={() => setPacePreference(option.value)}
                                    className={`w-full text-left px-4 py-3 rounded-lg border-2 transition-all ${pacePreference === option.value
                                            ? 'border-blue-500 bg-blue-50'
                                            : 'border-gray-200 hover:border-gray-300'
                                        }`}
                                >
                                    <div className="font-medium text-gray-900">{option.label}</div>
                                    <div className="text-xs text-gray-600 mt-1">{option.desc}</div>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Field 4: Stress Tolerance */}
                    <div>
                        <label className="block text-sm font-medium text-gray-900 mb-2">
                            Stress tolerance
                        </label>
                        <p className="text-xs text-gray-600 mb-3">
                            This determines buffer time — no judgment, only planning
                        </p>
                        <div className="space-y-2">
                            {[
                                { value: 'low' as const, label: 'Low', desc: 'Extra buffer for stress management' },
                                { value: 'medium' as const, label: 'Medium', desc: 'Standard buffer included' },
                                { value: 'high' as const, label: 'High', desc: 'Minimal buffer, comfortable with pressure' }
                            ].map(option => (
                                <button
                                    key={option.value}
                                    onClick={() => setStressTolerance(option.value)}
                                    className={`w-full text-left px-4 py-3 rounded-lg border-2 transition-all ${stressTolerance === option.value
                                            ? 'border-blue-500 bg-blue-50'
                                            : 'border-gray-200 hover:border-gray-300'
                                        }`}
                                >
                                    <div className="font-medium text-gray-900">{option.label}</div>
                                    <div className="text-xs text-gray-600 mt-1">{option.desc}</div>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Field 5: Goal Framing */}
                    <div>
                        <label className="block text-sm font-medium text-gray-900 mb-2">
                            Goal framing
                        </label>
                        <p className="text-xs text-gray-600 mb-3">
                            This affects language tone only — not time allocation or structure
                        </p>
                        <div className="space-y-2">
                            {[
                                { value: 'exam-certainty' as const, label: 'Exam Certainty', desc: 'Focus on understanding and confidence' },
                                { value: 'rank-optimization' as const, label: 'Rank Optimization', desc: 'Firmer wording, performance-focused' }
                            ].map(option => (
                                <button
                                    key={option.value}
                                    onClick={() => setGoalFraming(option.value)}
                                    className={`w-full text-left px-4 py-3 rounded-lg border-2 transition-all ${goalFraming === option.value
                                            ? 'border-blue-500 bg-blue-50'
                                            : 'border-gray-200 hover:border-gray-300'
                                        }`}
                                >
                                    <div className="font-medium text-gray-900">{option.label}</div>
                                    <div className="text-xs text-gray-600 mt-1">{option.desc}</div>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="sticky bottom-0 bg-gray-50 border-t border-gray-200 px-6 py-4 flex justify-end gap-3">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 text-gray-700 hover:text-gray-900 transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleSubmit}
                        className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                    >
                        Generate Plan
                    </button>
                </div>
            </div>
        </div>
    );
}
