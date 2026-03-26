import { useState } from "react";
import { QuestionCard } from "./QuestionCard";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAppStore } from "@/store/useAppStore";
import type { LearnerProfile } from "@/types";

interface LearnerSetupModalProps {
    open: boolean;
    onComplete: (profile: LearnerProfile) => void;
}

export function LearnerSetupModal({ open, onComplete }: LearnerSetupModalProps) {
    const [step, setStep] = useState(0);
    const [learnerProfile, setLearnerProfile] = useState<LearnerProfile>({
        level: 'beginner',
        learningStyle: 'reading',
        weakAreas: [],
        strengths: [],
        pace: 'medium',
        startingLevel: 'beginner',
        explanationPreference: 'intuition-first',
        learningPace: 'medium',
        goalType: 'awareness'
    });

    const questions = [
        {
            key: "startingLevel" as keyof LearnerProfile,
            question: "Have you studied this topic before?",
            options: [
                { label: "🌱 Never", value: "zero" },
                { label: "🌿 A little", value: "basic" },
                { label: "🌳 I know the basics", value: "intermediate" },
                { label: "🚀 I already use this", value: "advanced" }
            ]
        },
        {
            key: "explanationPreference" as keyof LearnerProfile,
            question: "What helps you understand faster?",
            options: [
                { label: "📘 Real-world examples first", value: "example-first" },
                { label: "💡 Simple intuition, then details", value: "intuition-first" },
                { label: "📐 Clear definitions & structure", value: "structure-first" }
            ]
        },
        {
            key: "learningPace" as keyof LearnerProfile,
            question: "Which learning pace feels comfortable?",
            options: [
                { label: "🐢 Slow & detailed", value: "slow" },
                { label: "⚖️ Balanced", value: "medium" },
                { label: "⚡ Fast overview", value: "fast" }
            ]
        },
        {
            key: "goalType" as keyof LearnerProfile,
            question: "Why are you learning this?",
            options: [
                { label: "🛠️ Build real skills", value: "skill" },
                { label: "🎯 Exams / tests", value: "exam" },
                { label: "🌍 Understand the topic", value: "awareness" }
            ]
        }
    ];

    const setLearnerProfileStore = useAppStore(state => state.setLearnerProfile);

    function handleSelect(value: string) {
        const key = questions[step].key;

        const updatedProfile = {
            ...learnerProfile,
            [key]: value
        };

        setLearnerProfile(updatedProfile);

        if (step === questions.length - 1) {
            // Save to store
            setLearnerProfileStore(updatedProfile);

            // Save to localStorage for backup/legacy
            localStorage.setItem("learnerProfile", JSON.stringify(updatedProfile));

            // Complete the flow
            onComplete(updatedProfile);
        } else {
            setStep(step + 1);
        }
    }

    return (
        <Dialog open={open} onOpenChange={() => { }}>
            <DialogContent className="sm:max-w-[600px] p-0 gap-0">
                <DialogHeader className="px-6 pt-6 pb-2">
                    <DialogTitle className="text-lg font-semibold text-slate-700 dark:text-slate-300">
                        Let's personalize your learning experience
                    </DialogTitle>
                </DialogHeader>

                <QuestionCard
                    question={questions[step].question}
                    options={questions[step].options}
                    onSelect={handleSelect}
                    step={step + 1}
                    total={questions.length}
                />
            </DialogContent>
        </Dialog>
    );
}
