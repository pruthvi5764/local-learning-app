import { useAppStore } from "@/store/useAppStore";

export function MobileGreeting() {
    const { user } = useAppStore();

    const getTimeGreeting = () => {
        const hour = new Date().getHours();
        if (hour < 12) return "Good Morning";
        if (hour < 18) return "Good Afternoon";
        return "Good Evening";
    };

    return (
        <div className="mb-6 px-4">
            <h1 className="text-3xl font-light text-slate-900 dark:text-white tracking-tight">
                {getTimeGreeting()}, <br />
                <span className="font-bold text-transparent bg-clip-text bg-gradient-to-r from-indigo-500 to-purple-600">
                    {user?.displayName?.split(' ')[0] || 'Learner'}
                </span>
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
                Your daily focus is ready. Let's make progress.
            </p>
        </div>
    );
}
