import { useAppStore } from "@/store/useAppStore";
import { Flame, Bell } from "lucide-react";

export function MobileHeader() {
    const { user, userProgress } = useAppStore();

    return (
        <div id="mobile-header" className="flex items-center justify-between py-6 px-4">
            <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-full p-[2px] border-2 border-slate-100 dark:border-slate-800">
                    <div className="h-full w-full rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center overflow-hidden">
                        {user?.photoURL ? (
                            <img src={user.photoURL} alt="User" className="h-full w-full object-cover" />
                        ) : (
                            <span className="text-sm font-bold text-slate-500 dark:text-slate-400">
                                {user?.displayName?.charAt(0) || 'U'}
                            </span>
                        )}
                    </div>
                </div>
                <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white leading-none mb-1.5">
                        {user?.displayName || 'Learner'}
                    </h2>
                    <div className="flex items-center gap-2">
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                            Level {userProgress.level || 1}
                        </span>
                    </div>
                </div>
            </div>

            <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-purple-50 dark:bg-purple-500/10 border border-purple-100 dark:border-purple-500/20">
                    <Flame className="h-4 w-4 text-purple-500 fill-purple-500" />
                    <span className="text-xs font-bold text-purple-700 dark:text-purple-400">
                        {userProgress.streak}
                    </span>
                </div>
                <button className="h-9 w-9 flex items-center justify-center rounded-full bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 shadow-sm">
                    <Bell className="h-5 w-5" />
                </button>
            </div>
        </div>
    );
}
