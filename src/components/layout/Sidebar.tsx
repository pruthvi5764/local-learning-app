
import { useAppStore } from "@/store/useAppStore";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import {
    LayoutDashboard,
    Code,
    Database,
    Server,
    Globe,
    Cpu,
    Layers,
    Terminal,
    User as UserIcon,
    LogOut,
    X,
    Search,
    Sun,
    Moon,
    ChevronRight,
    ChevronLeft,
    CircuitBoard
} from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import { auth } from "@/lib/firebase";

const iconMap: Record<string, any> = {
    Layout: LayoutDashboard, Code, Database, Server, Globe, Cpu, Layers, Terminal
};

interface SidebarProps {
    onNavigate?: () => void;
    collapsed?: boolean;
    onToggleCollapse?: () => void;
}

// Verified Sidebar for correct icon usage
export function Sidebar({ onNavigate, collapsed, onToggleCollapse }: SidebarProps) {
    const { categories, userProgress, setUser, theme, setTheme } = useAppStore();
    const location = useLocation();
    const navigate = useNavigate();
    const [searchQuery, setSearchQuery] = useState("");

    const handleLogout = async () => {
        try {
            await auth.signOut();
            setUser(null);
            navigate("/login");
            if (onNavigate) onNavigate();
        } catch (error) {
            console.error("Logout failed", error);
        }
    };

    const filteredCategories = categories
        .filter(cat => cat.id !== 'quick-notes-category') // Exclude Quick Notes from sidebar
        .map(cat => ({
            ...cat,
            topics: (cat.topics || []).filter(t =>
                t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                cat.title.toLowerCase().includes(searchQuery.toLowerCase())
            )
        })).filter(cat => cat.topics?.length > 0);

    return (
        <div className="flex h-full flex-col bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 transition-colors duration-300 relative">
            {/* Collapse Toggle (Desktop Only) */}
            {onToggleCollapse && (
                <button
                    onClick={onToggleCollapse}
                    className="hidden md:flex absolute -right-3 top-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-full p-1 shadow-md z-50 hover:bg-slate-100"
                >
                    {collapsed ? <ChevronRight className="h-3 w-3" /> : <ChevronLeft className="h-3 w-3" />}
                </button>
            )}

            {/* Header */}
            <div className={cn("flex items-center p-6 pb-2 transition-all", collapsed ? "justify-center px-2" : "justify-between")}>
                <div className="flex items-center gap-2 font-bold text-xl tracking-tight text-slate-900 dark:text-white overflow-hidden">
                    <img src="/logo.png" alt="LearnEng" className="h-8 w-8 min-w-[32px] rounded-lg object-contain bg-black/10 dark:bg-black/30 p-1" />
                    {!collapsed && <span>LearnEng</span>}
                </div>
                {onNavigate && (
                    <Button variant="ghost" size="icon" onClick={onNavigate} className="md:hidden">
                        <X className="h-5 w-5" />
                    </Button>
                )}
            </div>

            {/* Search - Hide when collapsed */}
            {!collapsed && (
                <div className="px-6 py-2">
                    <div className="relative">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
                        <Input
                            placeholder="Search topics..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-9 bg-slate-50 dark:bg-slate-900 border-transparent focus:bg-white dark:focus:bg-slate-950 focus:border-slate-200 dark:focus:border-slate-800 transition-all rounded-xl"
                        />
                    </div>
                </div>
            )}

            {/* Stats Minimal */}
            <div className={cn("px-6 py-2 flex items-center text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider", collapsed ? "justify-center flex-col gap-1" : "justify-between")}>
                <span>Lvl {userProgress.level}</span>
                {!collapsed && <span>{userProgress.xp} XP</span>}
            </div>

            <ScrollArea className="flex-1 px-4">
                <div className="space-y-1 py-2">
                    <Link to="/" onClick={onNavigate}>
                        <Button
                            variant="ghost"
                            className={cn(
                                "w-full justify-start font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-lg",
                                location.pathname === "/" && "bg-slate-100 text-slate-900 font-semibold",
                                collapsed && "justify-center px-0"
                            )}
                            title={collapsed ? "Dashboard" : undefined}
                        >
                            <LayoutDashboard className={cn("h-4 w-4", !collapsed && "mr-3")} />
                            {!collapsed && "Dashboard"}
                        </Button>
                    </Link>

                    {/* GLOBAL DEVELOPER CORNER LINK */}
                    <div className="mb-1">
                        <Button
                            asChild
                            variant="ghost"
                            className={cn(
                                "w-full justify-start font-medium text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/30 rounded-lg",
                                location.pathname === "/global-corner" && "bg-indigo-100 dark:bg-indigo-950/50",
                                collapsed && "justify-center px-0"
                            )}
                            title={collapsed ? "Global Developer Corner" : undefined}
                        >
                            <Link to="/global-corner" onClick={onNavigate}>
                                <CircuitBoard className={cn("h-4 w-4", !collapsed && "mr-3")} />
                                {!collapsed && "Global Dev Corner"}
                            </Link>
                        </Button>
                    </div>

                    <div className="pt-4 pb-2">
                        {!collapsed && (
                            <h4 className="px-4 text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                                My Learning
                            </h4>
                        )}
                        {filteredCategories.map((category) => {
                            const Icon = iconMap[category.icon] || Code;
                            const isActive = location.pathname.includes(`/category/${category.id}`);

                            return (
                                <div key={category.id} className="mb-1">
                                    <Button
                                        asChild
                                        variant="ghost"
                                        className={cn(
                                            "w-full justify-start text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-lg h-9",
                                            isActive && "bg-slate-100 text-slate-900",
                                            collapsed && "justify-center px-0"
                                        )}
                                        title={collapsed ? category.title : undefined}
                                    >
                                        <Link
                                            to={`/category/${category.id}`}
                                            onClick={onNavigate}
                                        >
                                            <Icon className={cn("h-4 w-4 opacity-70", !collapsed && "mr-3")} />
                                            {!collapsed && <span className="truncate">{category.title}</span>}
                                        </Link>
                                    </Button>
                                    {isActive && (
                                        <div className="ml-9 border-l border-slate-200 pl-2 mt-1 space-y-0.5">
                                            {category.topics.map((topic, index) => (
                                                <Button
                                                    key={topic.id || index}
                                                    asChild
                                                    variant="ghost"
                                                    size="sm"
                                                    className="w-full justify-start h-7 text-xs text-slate-500 hover:text-slate-900"
                                                >
                                                    <Link
                                                        to={`/category/${category.id}#topic-${topic.id}`}
                                                        onClick={(e) => {
                                                            onNavigate?.();
                                                            // Optional: smooth scroll if already on the page
                                                            if (location.pathname === `/category/${category.id}`) {
                                                                document.getElementById(`topic-${topic.id}`)?.scrollIntoView({ behavior: 'smooth' });
                                                            }
                                                        }}
                                                    >
                                                        {topic.title}
                                                    </Link>
                                                </Button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            </ScrollArea>

            {/* Footer */}
            <div className="p-4 border-t border-slate-100 dark:border-slate-800 space-y-1">
                <Button
                    variant="ghost"
                    className={cn(
                        "w-full justify-start text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800",
                        collapsed && "justify-center px-0"
                    )}
                    size="sm"
                    onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                    title={collapsed ? (theme === 'dark' ? 'Light Mode' : 'Dark Mode') : undefined}
                >
                    {theme === 'dark' ?
                        <Sun className={cn("h-4 w-4", !collapsed && "mr-3")} /> :
                        <Moon className={cn("h-4 w-4", !collapsed && "mr-3")} />
                    }
                    {!collapsed && (theme === 'dark' ? 'Light Mode' : 'Dark Mode')}
                </Button>

                <Link to="/profile" onClick={onNavigate}>
                    <Button
                        variant="ghost"
                        className={cn(
                            "w-full justify-start text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800",
                            collapsed && "justify-center px-0"
                        )}
                        size="sm"
                        title={collapsed ? "Profile & Settings" : undefined}
                    >
                        <UserIcon className={cn("h-4 w-4", !collapsed && "mr-3")} />
                        {!collapsed && "Profile & Settings"}
                    </Button>
                </Link>

                <Button
                    variant="ghost"
                    className={cn(
                        "w-full justify-start text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/10",
                        collapsed && "justify-center px-0"
                    )}
                    size="sm"
                    onClick={handleLogout}
                    title={collapsed ? "Sign Out" : undefined}
                >
                    <LogOut className={cn("h-4 w-4", !collapsed && "mr-3")} />
                    {!collapsed && "Sign Out"}
                </Button>
            </div>
        </div>
    );
}
