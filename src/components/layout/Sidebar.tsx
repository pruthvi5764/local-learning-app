import { useAppStore } from "@/store/useAppStore";
import { cn } from "@/lib/utils";
import {
    LayoutDashboard,
    Code,
    Database,
    Server,
    Globe,
    Cpu,
    Layers,
    Terminal,
    LogOut,
    Search,
    BookOpen,
    Zap,
    Activity,
    Hexagon,
    Target,
    Settings
} from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useState, useMemo } from "react";
import { auth } from "@/lib/firebase";
import { motion } from "framer-motion";

const iconMap: Record<string, any> = {
    Layout: LayoutDashboard, Code, Database, Server, Globe, Cpu, Layers, Terminal, BookOpen, Zap, Activity, Target
};

interface SidebarProps {
    onNavigate?: () => void;
}

export function Sidebar({ onNavigate }: SidebarProps) {
    const categories = useAppStore(state => state.categories);
    const userProgress = useAppStore(state => state.userProgress);
    const setUser = useAppStore(state => state.setUser);
    const location = useLocation();
    const navigate = useNavigate();
    const [nodeSearch, setNodeSearch] = useState("");

    const handleLogout = async () => {
        await auth.signOut();
        setUser(null);
        navigate("/login");
    };

    const mainNav = [
        { name: "Home", path: "/", icon: LayoutDashboard },
        { name: "Library", path: "/library", icon: BookOpen },
        { name: "Assessments", path: "/exam-corner", icon: Target },
        { name: "Community", path: "/global-corner", icon: Globe },
    ];

    const filteredCategories = useMemo(() => {
        return categories
            .filter(c => c.id !== 'quick-notes-category')
            .filter(c => c.title.toLowerCase().includes(nodeSearch.toLowerCase()));
    }, [categories, nodeSearch]);

    const isPathActive = (path: string) => {
        if (path === '/' && location.pathname !== '/') return false;
        return location.pathname.startsWith(path);
    };

    return (
        <div className="h-[calc(100vh-2rem)] flex flex-col bg-[#05070a]/60 backdrop-blur-3xl border border-white/10 rounded-[2.5rem] w-[260px] shadow-[0_0_50px_rgba(0,0,0,0.5)] relative overflow-hidden my-4 ml-4">
            {/* --- MAIN NAVIGATION --- */}
            <div className="flex-1 px-3 overflow-y-auto no-scrollbar">
                <div className="space-y-6 py-6">
                    {/* Header Label */}

                    {/* Primary Links */}
                    <div className="space-y-1">
                        {mainNav.map((item) => (
                            <Link
                                key={item.path}
                                to={item.path}
                                onClick={onNavigate}
                                className={cn(
                                    "flex items-center gap-3 px-4 py-3 rounded-2xl transition-all relative group",
                                    isPathActive(item.path) 
                                        ? "bg-indigo-600/10 text-white" 
                                        : "text-slate-400 hover:bg-white/5 hover:text-white"
                                )}
                            >
                                <item.icon className={cn(
                                    "w-4 h-4 transition-colors",
                                    isPathActive(item.path) ? "text-indigo-400" : "group-hover:text-white"
                                )} />
                                <span className="text-[13px] font-bold tracking-tight">{item.name}</span>
                                
                                {isPathActive(item.path) && (
                                    <motion.div 
                                        layoutId="active-pill"
                                        className="absolute left-0 w-1 h-5 bg-indigo-500 rounded-r-full shadow-[0_0_10px_rgba(99,102,241,0.5)]"
                                    />
                                )}
                            </Link>
                        ))}
                    </div>

                    {/* Active Channels (Categories) with Search Nodes */}
                    <div className="space-y-4 pt-4 border-t border-white/5">
                        <div className="px-3 flex items-center justify-between">
                            <span className="text-[9px] font-black uppercase tracking-[0.3em] text-slate-600">Categories</span>
                        </div>
                        
                        {/* Internal Node Search */}
                        <div className="px-1">
                            <div className="relative group/node-search">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-600 group-focus-within/node-search:text-indigo-400 transition-colors" />
                                <input 
                                    type="text" 
                                    placeholder="Find..."
                                    value={nodeSearch}
                                    onChange={(e) => setNodeSearch(e.target.value)}
                                    className="w-full bg-white/5 border border-white/5 rounded-xl pl-8 pr-3 py-2 text-[10px] font-bold placeholder:text-slate-700 focus:outline-none focus:border-indigo-500/30 transition-all text-white"
                                />
                            </div>
                        </div>

                        <div className="space-y-0.5 max-h-[300px] overflow-y-auto no-scrollbar">
                            {filteredCategories.length > 0 ? (
                                filteredCategories.map((cat) => {
                                    const Icon = iconMap[cat.icon] || Code;
                                    return (
                                        <Link
                                            key={cat.id}
                                            to={`/library?category=${cat.id}`}
                                            className="flex items-center gap-3 px-3 py-2 rounded-xl text-slate-500 hover:bg-white/5 hover:text-white transition-all group/channel"
                                        >
                                            <Icon className="w-3.5 h-3.5 opacity-60 group-hover/channel:opacity-100" />
                                            <span className="text-[11px] font-bold tracking-tight truncate">{cat.title}</span>
                                        </Link>
                                    );
                                })
                            ) : (
                                <div className="px-3 py-2 text-[10px] font-bold text-slate-700 italic">Empty</div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* --- BOTTOM PROFILE --- */}
            <div className="p-4 border-t border-white/5 bg-black/40 mt-auto">
                <div className="flex flex-col gap-1 mb-4">
                    <button 
                        onClick={() => navigate('/settings')}
                        className={cn(
                            "flex items-center gap-3 px-3 py-2 rounded-xl transition-all",
                            (location.pathname === '/settings' || location.pathname === '/profile')
                                ? "bg-white/10 text-white" 
                                : "text-slate-500 hover:bg-white/5 hover:text-white"
                        )}
                    >
                        <Settings className={cn(
                            "w-4 h-4",
                            (location.pathname === '/settings' || location.pathname === '/profile') ? "text-indigo-400" : ""
                        )} />
                        <span className="text-xs font-bold tracking-tight">Settings</span>
                    </button>
                    
                    <button 
                        onClick={handleLogout}
                        className="flex items-center gap-3 px-3 py-2 rounded-xl text-rose-500/50 hover:bg-rose-500/10 hover:text-rose-400 transition-all"
                    >
                        <LogOut className="w-4 h-4" />
                        <span className="text-xs font-bold tracking-tight">Logout</span>
                    </button>
                </div>

                <div className="flex items-center gap-3 px-3 py-2 bg-white/5 rounded-2xl border border-white/5">
                    <div className="w-8 h-8 rounded-lg bg-slate-800 border border-white/10 overflow-hidden">
                         <img src={auth.currentUser?.photoURL || "https://api.dicebear.com/7.x/avataaars/svg?seed=Scholar"} alt="Profile" className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <div className="text-[11px] font-black text-white truncate uppercase tracking-tighter">{auth.currentUser?.displayName || 'Learner'}</div>
                    </div>
                </div>
            </div>
            
            <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.02] pointer-events-none" />
        </div>
    );
}
