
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
    CircuitBoard,
    Mail,
    Phone,
    Instagram,
    MessageSquare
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
        <div className="flex h-full w-full flex-col bg-[#060b26] border-r border-[#1a1f37] text-slate-300 transition-all duration-300 relative rounded-[20px] overflow-hidden shadow-2xl">
            {/* Vision UI Background Accent */}
            <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-b from-indigo-500/10 to-transparent pointer-events-none" />

            {/* Collapse Toggle (Desktop Only) */}
            {onToggleCollapse && (
                <button
                    onClick={onToggleCollapse}
                    className="hidden md:flex absolute -right-3 top-8 bg-indigo-600 border border-indigo-500 rounded-full p-1 shadow-lg shadow-indigo-500/40 z-50 hover:scale-110 transition-transform text-white translate-x-1/2"
                >
                    {collapsed ? <ChevronRight className="h-3 w-3" /> : <ChevronLeft className="h-3 w-3" />}
                </button>
            )}

            {/* Header */}
            <div className={cn("flex flex-col items-center pt-8 pb-4 transition-all px-6")}>
                <div className={cn("flex items-center gap-3 w-full", collapsed ? "justify-center" : "")}>
                    <div className="h-8 w-8 min-w-[32px] rounded-xl bg-gradient-to-tl from-indigo-500 to-purple-500 p-[1px] shadow-lg shadow-indigo-500/30">
                        <div className="h-full w-full rounded-xl bg-[#060b26] flex items-center justify-center">
                            <div className="text-white font-bold font-outfit text-sm">V</div>
                        </div>
                    </div>
                    {!collapsed && <span className="text-xs font-bold text-white font-outfit tracking-widest uppercase">VISION UI FREE</span>}
                </div>

                {!collapsed && (
                    <div className="w-full h-px bg-gradient-to-r from-transparent via-white/10 to-transparent mt-6 mb-2" />
                )}

                {onNavigate && (
                    <Button variant="ghost" size="icon" onClick={onNavigate} className="md:hidden absolute top-4 right-4 text-slate-400 hover:text-white">
                        <X className="h-5 w-5" />
                    </Button>
                )}
            </div>

            <ScrollArea className="flex-1 px-4 custom-scrollbar">
                <div className="space-y-1.5 py-4">
                    <Link to="/" onClick={onNavigate}>
                        <Button
                            variant="ghost"
                            className={cn(
                                "w-full justify-start font-medium rounded-[15px] transition-all duration-200 h-11",
                                location.pathname === "/"
                                    ? "bg-indigo-600 text-white shadow-lg shadow-indigo-500/40 hover:bg-indigo-700 hover:text-white"
                                    : "text-slate-400 hover:text-white hover:bg-white/5",
                                collapsed && "justify-center px-0"
                            )}
                            title={collapsed ? "Dashboard" : undefined}
                        >
                            <div className={cn(
                                "flex items-center justify-center rounded-[10px] p-1.5 transition-colors",
                                location.pathname === "/" ? "bg-white/20" : "bg-transparent text-indigo-500",
                                !collapsed && "mr-3"
                            )}>
                                <LayoutDashboard className="h-4 w-4" />
                            </div>
                            {!collapsed && <span className="text-xs font-bold">Dashboard</span>}
                        </Button>
                    </Link>

                    {/* GLOBAL DEVELOPER CORNER LINK */}
                    <div className="mb-1">
                        <Button
                            asChild
                            variant="ghost"
                            className={cn(
                                "w-full justify-start font-medium rounded-[15px] transition-all duration-200 h-11",
                                location.pathname === "/global-corner"
                                    ? "bg-indigo-600 text-white shadow-lg shadow-indigo-500/40 hover:bg-indigo-700 hover:text-white"
                                    : "text-slate-400 hover:text-white hover:bg-white/5",
                                collapsed && "justify-center px-0"
                            )}
                            title={collapsed ? "Global Developer Corner" : undefined}
                        >
                            <Link to="/global-corner" onClick={onNavigate}>
                                <div className={cn(
                                    "flex items-center justify-center rounded-[10px] p-1.5 transition-colors",
                                    location.pathname === "/global-corner" ? "bg-white/20" : "bg-transparent text-white",
                                    !collapsed && "mr-3"
                                )}>
                                    <CircuitBoard className="h-4 w-4" />
                                </div>
                                {!collapsed && <span className="text-xs font-bold">Global Dev Corner</span>}
                            </Link>
                        </Button>
                    </div>

                    {/* EXAM CORNER LINK  */}
                    <div className="mb-1">
                        <Button
                            asChild
                            variant="ghost"
                            className={cn(
                                "w-full justify-start font-medium rounded-[15px] transition-all duration-200 h-11",
                                location.pathname === "/exam-corner"
                                    ? "bg-indigo-600 text-white shadow-lg shadow-indigo-500/40 hover:bg-indigo-700 hover:text-white"
                                    : "text-slate-400 hover:text-white hover:bg-white/5",
                                collapsed && "justify-center px-0"
                            )}
                            title={collapsed ? "Exam Corner" : undefined}
                        >
                            <Link to="/exam-corner" onClick={onNavigate}>
                                <div className={cn(
                                    "flex items-center justify-center rounded-[10px] p-1.5 transition-colors",
                                    location.pathname === "/exam-corner" ? "bg-white/20" : "bg-transparent text-green-400",
                                    !collapsed && "mr-3"
                                )}>
                                    <div className="h-4 w-4 flex items-center justify-center">
                                        <div className="h-1.5 w-1.5 bg-current rounded-full" />
                                    </div>
                                </div>
                                {!collapsed && <span className="text-xs font-bold">Exam Corner</span>}
                            </Link>
                        </Button>
                    </div>

                </div>
            </ScrollArea>

            {/* Bottom Section: Account & Help (Fixed at Bottom) */}
            <div className="mt-auto px-4 pb-6 space-y-1.5">
                {!collapsed && (
                    <>
                        <div className="w-full h-px bg-gradient-to-r from-transparent via-white/10 to-transparent my-4" />
                        <h4 className="px-2 text-[10px] font-bold text-white uppercase tracking-wider mb-2 font-outfit">
                            ACCOUNT PAGES
                        </h4>
                    </>
                )}

                <Link to="/profile" onClick={onNavigate}>
                    <Button
                        variant="ghost"
                        className={cn(
                            "w-full justify-start font-medium rounded-[15px] transition-all duration-200 h-11",
                            location.pathname === "/profile"
                                ? "bg-indigo-600 text-white shadow-lg shadow-indigo-500/40 hover:bg-indigo-700 hover:text-white"
                                : "text-slate-400 hover:text-white hover:bg-white/5",
                            collapsed && "justify-center px-0"
                        )}
                        size="sm"
                        title={collapsed ? "Profile" : undefined}
                    >
                        <div className={cn(
                            "flex items-center justify-center rounded-[10px] p-1.5 transition-colors",
                            location.pathname === "/profile" ? "bg-white/20" : "bg-transparent text-white",
                            !collapsed && "mr-3"
                        )}>
                            <UserIcon className="h-4 w-4" />
                        </div>
                        {!collapsed && <span className="text-xs font-bold">Profile</span>}
                    </Button>
                </Link>

                <Button
                    variant="ghost"
                    className={cn(
                        "w-full justify-start font-medium rounded-[15px] transition-all duration-200 h-11 text-slate-400 hover:text-white hover:bg-white/5",
                        collapsed && "justify-center px-0"
                    )}
                    size="sm"
                    onClick={handleLogout}
                    title={collapsed ? "Sign Out" : undefined}
                >
                    <div className={cn(
                        "flex items-center justify-center rounded-[10px] p-1.5 transition-colors bg-transparent text-red-400",
                        !collapsed && "mr-3"
                    )}>
                        <LogOut className="h-4 w-4" />
                    </div>
                    {!collapsed && <span className="text-xs font-bold">Sign Out</span>}
                </Button>

                {/* SUPPORT & FEEDBACK (Clean Link) */}
                {!collapsed && (
                    <div className="mt-4 mx-2">
                        <Link to="/support" onClick={onNavigate}>
                            <Button
                                className="w-full bg-[#1a1f37] text-white hover:bg-indigo-600 transition-colors h-10 rounded-xl text-xs font-bold uppercase tracking-wide border border-white/5 shadow-lg flex items-center justify-center gap-2 group"
                            >
                                <span className="h-5 w-5 rounded-full bg-indigo-500/20 flex items-center justify-center group-hover:bg-white/20 transition-colors">
                                    <MessageSquare className="h-3 w-3 text-indigo-400 group-hover:text-white" />
                                </span>
                                Support & Feedback
                            </Button>
                        </Link>
                    </div>
                )}
            </div>
        </div>
    );
}
