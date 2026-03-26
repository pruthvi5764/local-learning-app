import { useAppStore } from "@/store/useAppStore";
import { useNavigate } from "react-router-dom";
import { BookOpen, GraduationCap, ChevronRight } from "lucide-react";

export function RecentCarousel() {
    const { categories } = useAppStore();
    const navigate = useNavigate();

    const activeCourses = categories
        .filter(cat => cat.id !== 'quick-notes-category' && (cat.totalProgress || 0) < 100)
        .slice(0, 5);

    if (activeCourses.length === 0) return null;

    return (
        <div id="recent-carousel" className="mb-8">
            <div className="flex items-center justify-between px-4 mb-4">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">Jump Back In</h3>
                <button
                    onClick={() => navigate('/library')}
                    className="text-xs font-semibold text-indigo-500 flex items-center gap-1"
                >
                    View All <ChevronRight className="h-3 w-3" />
                </button>
            </div>

            <div className="flex gap-4 overflow-x-auto pb-4 px-4 scrollbar-hide snap-x">
                {activeCourses.map((course) => (
                    <div
                        key={course.id}
                        onClick={() => navigate(`/category/${course.id}`)}
                        className="snap-start shrink-0 w-[260px] p-4 rounded-3xl bg-white dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800 shadow-sm active:scale-95 transition-transform"
                    >
                        <div className="flex items-start justify-between mb-4">
                            <div className="h-10 w-10 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                                <BookOpen className="h-5 w-5" />
                            </div>
                            <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500">
                                {course.totalProgress || 0}%
                            </span>
                        </div>

                        <h4 className="font-bold text-slate-900 dark:text-slate-100 line-clamp-1 mb-1">
                            {course.title}
                        </h4>
                        <p className="text-xs text-slate-500 mb-3">
                            {course.level || 'Beginner'} Course
                        </p>

                        <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div
                                className="h-full bg-indigo-500 rounded-full"
                                style={{ width: `${course.totalProgress || 0}%` }}
                            />
                        </div>
                    </div>
                ))}

                {/* Library Card */}
                <div
                    onClick={() => navigate('/library')}
                    className="snap-start shrink-0 w-[100px] flex flex-col items-center justify-center rounded-3xl bg-slate-50 dark:bg-slate-900/30 border border-dashed border-slate-200 dark:border-slate-800"
                >
                    <div className="h-8 w-8 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center mb-2">
                        <GraduationCap className="h-4 w-4 text-slate-500" />
                    </div>
                    <span className="text-xs text-slate-500 font-medium">Library</span>
                </div>
            </div>
        </div>
    );
}
