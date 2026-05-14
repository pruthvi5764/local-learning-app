import React, { useState } from 'react';
import { X, Calendar, Clock, AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import type { MasterCoachingPlan } from '@/types/examTypes';

interface CoachingPlanViewerProps {
    isOpen: boolean;
    onClose: () => void;
    plan: MasterCoachingPlan;
    onConfirm: (reason: string) => void;
    onAdjust: () => void;
    onCancel: () => void;
}

export function CoachingPlanViewer({
    isOpen,
    onClose,
    plan,
    onConfirm,
    onAdjust,
    onCancel
}: CoachingPlanViewerProps) {
    const [confirmationReason, setConfirmationReason] = useState<string>('');
    const [showConfirmation, setShowConfirmation] = useState(false);

    if (!isOpen) return null;

    const handleConfirm = () => {
        if (!confirmationReason) {
            alert('Please select or enter a reason for accepting this plan');
            return;
        }
        onConfirm(confirmationReason);
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
                {/* Header */}
                <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between z-10">
                    <div>
                        <h2 className="text-xl font-semibold text-gray-900">
                            Master Coaching Plan
                        </h2>
                        <p className="text-sm text-gray-600 mt-1">
                            {plan.examSummary.examName}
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
                <div className="px-6 py-6 space-y-8">
                    {/* Section 1: Exam Summary */}
                    <section>
                        <h3 className="text-lg font-semibold text-gray-900 mb-4">Exam Overview</h3>
                        <div className="bg-gray-50 rounded-lg p-4 grid grid-cols-2 gap-4">
                            <div>
                                <div className="text-xs text-gray-600">Exam Date</div>
                                <div className="text-sm font-medium text-gray-900 mt-1 flex items-center gap-2">
                                    <Calendar className="w-4 h-4" />
                                    {new Date(plan.examSummary.examDate).toLocaleDateString('en-US', {
                                        year: 'numeric',
                                        month: 'long',
                                        day: 'numeric'
                                    })}
                                </div>
                            </div>
                            <div>
                                <div className="text-xs text-gray-600">Days Remaining</div>
                                <div className="text-sm font-medium text-gray-900 mt-1 flex items-center gap-2">
                                    <Clock className="w-4 h-4" />
                                    {plan.examSummary.daysRemaining} days
                                </div>
                            </div>
                            <div>
                                <div className="text-xs text-gray-600">Preparation Weeks</div>
                                <div className="text-sm font-medium text-gray-900 mt-1">
                                    {plan.totalWeeks} weeks (+ {plan.bufferWeeks} week buffer)
                                </div>
                            </div>
                            <div>
                                <div className="text-xs text-gray-600">Attempts Allowed</div>
                                <div className="text-sm font-medium text-gray-900 mt-1">
                                    {plan.examSummary.attemptsAllowed}
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Section 2: Confidence Context */}
                    <section>
                        <h3 className="text-lg font-semibold text-gray-900 mb-4">Analysis Confidence</h3>
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                            <div className="flex items-start gap-3">
                                <div className="flex-1">
                                    <div className="text-sm font-medium text-blue-900">
                                        {plan.confidenceContext.reliabilityLevel.charAt(0).toUpperCase() +
                                            plan.confidenceContext.reliabilityLevel.slice(1)} Confidence
                                    </div>
                                    <div className="text-xs text-blue-800 mt-1">
                                        Analysis confidence: {(plan.confidenceContext.analysisConfidence * 100).toFixed(0)}%
                                    </div>
                                    {plan.confidenceContext.dataGaps.length > 0 && (
                                        <div className="text-xs text-blue-800 mt-2">
                                            <span className="font-medium">Data gaps:</span> {plan.confidenceContext.dataGaps.join(', ')}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Section 3: Phase Timeline */}
                    <section>
                        <h3 className="text-lg font-semibold text-gray-900 mb-4">Preparation Phases</h3>
                        <div className="space-y-4">
                            {plan.phases.map((phase) => {
                                const phaseColors: Record<number, { border: string; badge: string; dot: string }> = {
                                    1: { border: 'border-blue-200',   badge: 'bg-blue-100 text-blue-800',   dot: 'bg-blue-500' },
                                    2: { border: 'border-indigo-200', badge: 'bg-indigo-100 text-indigo-800', dot: 'bg-indigo-500' },
                                    3: { border: 'border-violet-200', badge: 'bg-violet-100 text-violet-800', dot: 'bg-violet-500' },
                                    4: { border: 'border-emerald-200',badge: 'bg-emerald-100 text-emerald-800',dot:'bg-emerald-500' },
                                    5: { border: 'border-amber-200',  badge: 'bg-amber-100 text-amber-800',  dot: 'bg-amber-500' },
                                };
                                const c = phaseColors[phase.phaseNumber];
                                const hasTopics = phase.allocatedTopics && phase.allocatedTopics.length > 0;

                                return (
                                    <div key={phase.phaseNumber} className={`border-2 ${c.border} rounded-xl p-4`}>
                                        {/* Phase Header */}
                                        <div className="flex items-start justify-between mb-3">
                                            <div>
                                                <div className="flex items-center gap-2 mb-1">
                                                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${c.badge}`}>
                                                        Phase {phase.phaseNumber}
                                                    </span>
                                                    <span className="text-sm font-semibold text-gray-900">{phase.phaseName}</span>
                                                </div>
                                                <div className="text-xs text-gray-500">
                                                    {phase.durationWeeks} week{phase.durationWeeks > 1 ? 's' : ''} •{' '}
                                                    {new Date(phase.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                                                    {' '}–{' '}
                                                    {new Date(phase.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                                                </div>
                                            </div>
                                            {hasTopics && (
                                                <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full shrink-0">
                                                    {phase.allocatedTopics!.length} topics
                                                </span>
                                            )}
                                        </div>

                                        {/* Phase Details */}
                                        <div className="space-y-1.5 text-sm mb-3">
                                            <div>
                                                <span className="font-medium text-gray-700">Intent: </span>
                                                <span className="text-gray-600">{phase.intent}</span>
                                            </div>
                                            <div>
                                                <span className="font-medium text-gray-700">Not for: </span>
                                                <span className="text-gray-600">{phase.notFor}</span>
                                            </div>
                                            <div>
                                                <span className="font-medium text-gray-700">Focus: </span>
                                                <span className="text-gray-600">{phase.focusDescription}</span>
                                            </div>
                                        </div>

                                        {/* Forensic Topic Allocation */}
                                        {hasTopics && (
                                            <div className="mt-3 pt-3 border-t border-dashed border-gray-200">
                                                <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                                                    📋 Forensically Allocated Topics
                                                </div>
                                                <div className="flex flex-wrap gap-1.5">
                                                    {phase.allocatedTopics!.slice(0, 12).map((t, i) => (
                                                        <div
                                                            key={i}
                                                            title={`${t.subjectName} | Evidence: ${t.evidenceScore} appearances\n${t.allocationReason}`}
                                                            className="flex items-center gap-1.5 text-xs bg-white border border-gray-200 rounded-full px-2.5 py-1 hover:shadow-sm transition-shadow cursor-default"
                                                        >
                                                            <span
                                                                className={`w-1.5 h-1.5 rounded-full shrink-0 ${c.dot}`}
                                                                style={{ opacity: Math.max(0.3, t.evidenceScore > 0 ? 1 : 0.3) }}
                                                            />
                                                            <span className="text-gray-700 truncate max-w-[140px]">{t.topicName}</span>
                                                            {t.evidenceScore > 0 && (
                                                                <span className="text-gray-400 shrink-0">{t.evidenceScore}</span>
                                                            )}
                                                        </div>
                                                    ))}
                                                    {phase.allocatedTopics!.length > 12 && (
                                                        <div className="flex items-center text-xs text-gray-400 px-2 py-1">
                                                            +{phase.allocatedTopics!.length - 12} more
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="text-xs text-gray-400 mt-2">
                                                    {phase.allocatedTopics![0]?.allocationReason}
                                                </div>
                                            </div>
                                        )}

                                        {/* Constraints + Success */}
                                        {phase.constraints.length > 0 && (
                                            <div className="mt-3 pt-3 border-t border-dashed border-gray-200">
                                                <div className="text-xs font-medium text-gray-700 mb-1">What not to worry about:</div>
                                                <ul className="text-xs text-gray-500 space-y-0.5">
                                                    {phase.constraints.map((c, i) => <li key={i}>• {c}</li>)}
                                                </ul>
                                            </div>
                                        )}
                                        {phase.successCriteria.length > 0 && (
                                            <div className="mt-2">
                                                <div className="text-xs font-medium text-gray-700 mb-1">Success feels like:</div>
                                                <ul className="text-xs text-gray-500 space-y-0.5">
                                                    {phase.successCriteria.map((s, i) => <li key={i}>✓ {s}</li>)}
                                                </ul>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </section>

                    {/* Section 4: Pacing Notes */}
                    {plan.pacingNotes.length > 0 && (
                        <section>
                            <h3 className="text-lg font-semibold text-gray-900 mb-4">Pacing Notes</h3>
                            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                                <ul className="text-sm text-green-900 space-y-2">
                                    {plan.pacingNotes.map((note, i) => (
                                        <li key={i} className="flex items-start gap-2">
                                            <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" />
                                            <span>{note}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </section>
                    )}

                    {/* Section 5: Risk & Reality Notes */}
                    {plan.riskNotes.length > 0 && (
                        <section>
                            <h3 className="text-lg font-semibold text-gray-900 mb-4">Risk & Reality</h3>
                            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                                <ul className="text-sm text-yellow-900 space-y-2">
                                    {plan.riskNotes.map((note, i) => (
                                        <li key={i} className="flex items-start gap-2">
                                            <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                                            <span>{note}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </section>
                    )}

                    {/* Section 6: Expectation Calibration (FIX 4 - PROMINENT) */}
                    <section>
                        <h3 className="text-lg font-semibold text-gray-900 mb-4">What to Expect</h3>
                        <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                            <p className="text-sm font-medium text-purple-900 mb-3">
                                These are normal parts of the journey:
                            </p>
                            <ul className="text-sm text-purple-800 space-y-2">
                                {plan.expectationCalibration.map((expectation, i) => (
                                    <li key={i} className="flex items-start gap-2">
                                        <span className="text-purple-400">•</span>
                                        <span>{expectation}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </section>

                    {/* Section 7: Explicit Non-Goals (PROMINENT) */}
                    <section>
                        <h3 className="text-lg font-semibold text-gray-900 mb-4">Explicit Non-Goals</h3>
                        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                            <p className="text-sm font-medium text-red-900 mb-3">
                                This plan is NOT about:
                            </p>
                            <ul className="text-sm text-red-800 space-y-2">
                                {plan.explicitNonGoals.map((nonGoal, i) => (
                                    <li key={i} className="flex items-start gap-2">
                                        <XCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                                        <span>{nonGoal}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </section>

                    {/* Section 8: Confirmation Gate (NON-SKIPPABLE) */}
                    <section className="border-t-4 border-gray-300 pt-6">
                        <h3 className="text-lg font-semibold text-gray-900 mb-4">
                            Does this journey make sense to you?
                        </h3>

                        {!showConfirmation ? (
                            <div className="space-y-3">
                                <p className="text-sm text-gray-600">
                                    Review the plan above. Only proceed if it feels achievable and aligned with your situation.
                                </p>
                                <div className="flex gap-3">
                                    <button
                                        onClick={() => setShowConfirmation(true)}
                                        className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
                                    >
                                        Yes, Start Preparation
                                    </button>
                                    <button
                                        onClick={onAdjust}
                                        className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                                    >
                                        Adjust Inputs
                                    </button>
                                    <button
                                        onClick={onCancel}
                                        className="px-6 py-2 text-gray-700 hover:text-gray-900 transition-colors"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-900 mb-2">
                                        Why does this plan work for you? (FIX 5: Required)
                                    </label>
                                    <p className="text-xs text-gray-600 mb-3">
                                        This helps us improve future plans and detect any concerns early
                                    </p>
                                    <div className="space-y-2 mb-3">
                                        {[
                                            'Feels manageable',
                                            'Matches my availability',
                                            'Reduces anxiety',
                                            'Timeline seems realistic'
                                        ].map(option => (
                                            <button
                                                key={option}
                                                onClick={() => setConfirmationReason(option)}
                                                className={`w-full text-left px-4 py-2 rounded-lg border-2 transition-all text-sm ${confirmationReason === option
                                                        ? 'border-green-500 bg-green-50 text-green-900'
                                                        : 'border-gray-200 hover:border-gray-300 text-gray-700'
                                                    }`}
                                            >
                                                {option}
                                            </button>
                                        ))}
                                    </div>
                                    <input
                                        type="text"
                                        value={confirmationReason}
                                        onChange={(e) => setConfirmationReason(e.target.value)}
                                        placeholder="Or write your own reason..."
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 text-sm"
                                    />
                                </div>
                                <div className="flex gap-3">
                                    <button
                                        onClick={handleConfirm}
                                        disabled={!confirmationReason}
                                        className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        Confirm & Start
                                    </button>
                                    <button
                                        onClick={() => setShowConfirmation(false)}
                                        className="px-6 py-2 text-gray-700 hover:text-gray-900 transition-colors"
                                    >
                                        Back
                                    </button>
                                </div>
                            </div>
                        )}
                    </section>
                </div>
            </div>
        </div>
    );
}
