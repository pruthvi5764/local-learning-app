interface QuestionOption {
    label: string;
    value: string;
}

interface QuestionCardProps {
    question: string;
    options: QuestionOption[];
    onSelect: (value: string) => void;
    step: number;
    total: number;
}

export function QuestionCard({ question, options, onSelect, step, total }: QuestionCardProps) {
    return (
        <div className="flex flex-col gap-6 p-6">
            {/* Progress Indicator */}
            <div className="flex items-center justify-between">
                <div className="text-sm font-medium text-slate-500 dark:text-slate-400">
                    Question {step} of {total}
                </div>
                <div className="flex gap-1.5">
                    {Array.from({ length: total }).map((_, i) => (
                        <div
                            key={i}
                            className={`h-1.5 w-8 rounded-full transition-all duration-300 ${i < step
                                    ? 'bg-gradient-to-r from-blue-500 to-purple-500'
                                    : 'bg-slate-200 dark:bg-slate-700'
                                }`}
                        />
                    ))}
                </div>
            </div>

            {/* Question */}
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white leading-tight">
                {question}
            </h2>

            {/* Options */}
            <div className="flex flex-col gap-3">
                {options.map((opt) => (
                    <button
                        key={opt.value}
                        onClick={() => onSelect(opt.value)}
                        className="group relative overflow-hidden rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-5 text-left transition-all duration-300 hover:border-blue-400 dark:hover:border-blue-500 hover:shadow-lg hover:scale-[1.02] active:scale-[0.98]"
                    >
                        {/* Gradient overlay on hover */}
                        <div className="absolute inset-0 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950/20 dark:to-purple-950/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                        {/* Content */}
                        <div className="relative flex items-center gap-3">
                            <span className="text-2xl">{opt.label.split(' ')[0]}</span>
                            <span className="text-base font-medium text-slate-700 dark:text-slate-200 group-hover:text-slate-900 dark:group-hover:text-white transition-colors">
                                {opt.label.substring(opt.label.indexOf(' ') + 1)}
                            </span>
                        </div>
                    </button>
                ))}
            </div>

            {/* Subtle hint */}
            <p className="text-xs text-center text-slate-400 dark:text-slate-500 mt-2">
                Click any option to continue
            </p>
        </div>
    );
}
