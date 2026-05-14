import { useAppStore } from '@/store/useAppStore';
import { useLoverStore } from '@/store/useLoverStore';
import { 
    Plus, 
    BrainCircuit, 
    MessageSquare, 
    LayoutDashboard, 
    BookOpen, 
    Target, 
    Compass,
    Zap,
    Cpu,
    Mic,
    PenTool,
    Network,
    Sparkles,
    ArrowUpRight,
    Heart
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';

// --- ADVANCED CORE TOOL BUTTON ---
interface ToolButtonProps {
    icon: any;
    label: string;
    description: string;
    onClick: () => void;
    color: "indigo" | "emerald" | "violet" | "amber";
}

const AdvancedToolButton = ({ icon: Icon, label, description, onClick, color }: ToolButtonProps) => {
    const colorMap = {
        indigo: "from-indigo-500/20 to-indigo-500/5 border-indigo-500/20 text-indigo-400 group-hover:border-indigo-500/40",
        emerald: "from-emerald-500/20 to-emerald-500/5 border-emerald-500/20 text-emerald-400 group-hover:border-emerald-500/40",
        violet: "from-violet-500/20 to-violet-500/5 border-violet-500/20 text-violet-400 group-hover:border-violet-500/40",
        amber: "from-amber-500/20 to-amber-500/5 border-amber-500/20 text-amber-400 group-hover:border-amber-500/40",
    };

    const glowMap = {
        indigo: "group-hover:shadow-[0_0_20px_rgba(99,102,241,0.2)]",
        emerald: "group-hover:shadow-[0_0_20px_rgba(16,185,129,0.2)]",
        violet: "group-hover:shadow-[0_0_20px_rgba(139,92,246,0.2)]",
        amber: "group-hover:shadow-[0_0_20px_rgba(245,158,11,0.2)]",
    };

    return (
        <motion.button
            whileHover={{ scale: 1.01, y: -2 }}
            whileTap={{ scale: 0.98 }}
            onClick={onClick}
            className={`
                group relative flex flex-col p-5 rounded-[2rem] 
                bg-gradient-to-br ${colorMap[color]}
                border backdrop-blur-xl transition-all duration-500
                ${glowMap[color]} text-left overflow-hidden
            `}
        >
            {/* Background Grain/Noise Effect */}
            <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-[url('https://grainy-gradients.vercel.app/noise.svg')]" />
            
            {/* Top Row: Icon and Arrow */}
            <div className="flex items-center justify-between mb-4">
                <div className={`w-12 h-12 rounded-2xl bg-black/40 flex items-center justify-center border border-white/5 group-hover:scale-110 transition-transform duration-500`}>
                    <Icon className="w-6 h-6" />
                </div>
                <ArrowUpRight className="w-4 h-4 text-white/10 group-hover:text-white/40 transition-colors" />
            </div>

            {/* Bottom Row: Label and Description */}
            <div className="space-y-1">
                <h4 className="text-sm font-black text-white uppercase tracking-tighter group-hover:tracking-normal transition-all duration-500">
                    {label}
                </h4>
                <p className="text-[10px] text-slate-500 font-medium leading-tight group-hover:text-slate-300 transition-colors line-clamp-1">
                    {description}
                </p>
            </div>

            {/* Corner Accent */}
            <div className={`absolute bottom-0 right-0 w-12 h-12 bg-gradient-to-tl from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity`} />
        </motion.button>
    );
};

export const AIPartnerButton = () => {
    const { toggleAssistant } = useAppStore();
    return (
        <AdvancedToolButton 
            icon={Sparkles} 
            label="AI Partner" 
            description="System Intelligence" 
            onClick={toggleAssistant} 
            color="indigo"
        />
    );
};

export const AICompanionButton = () => {
    const { setChatOpen, lover } = useLoverStore();
    const displayName = lover?.name || "AI Companion";
    
    return (
        <AdvancedToolButton 
            icon={Heart} 
            label={displayName} 
            description="Your Partner" 
            onClick={() => setChatOpen(true)} 
            color="violet"
        />
    );
};

export const QuickLessonButton = () => {
    const navigate = useNavigate();
    return (
        <AdvancedToolButton 
            icon={Zap} 
            label="Quick Lesson" 
            description="Rapid skill synthesis" 
            onClick={() => navigate('/library')} 
            color="emerald"
        />
    );
};

export const MindMapButton = () => {
    const navigate = useNavigate();
    return (
        <AdvancedToolButton 
            icon={Network} 
            label="Mind Map" 
            description="Structural knowledge" 
            onClick={() => navigate('/mindmap')} 
            color="violet"
        />
    );
};

export const QuickNoteButton = () => {
    const navigate = useNavigate();
    return (
        <AdvancedToolButton 
            icon={PenTool} 
            label="Quick Note" 
            description="Instant thought capture" 
            onClick={() => navigate('/quick-notes')} 
            color="amber"
        />
    );
};

// --- SIDEBAR WIDGETS ---

export const GoalStatusWidget = () => {
    const { categories } = useAppStore();
    const activeCategory = categories.find(c => c.totalProgress < 100) || categories[0];
    if (!activeCategory) return null;

    return (
        <div className="p-6 space-y-4">
            <div className="flex items-center justify-between">
                <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-500">Active Course</h4>
                <div className="flex items-center gap-1">
                    <span className="w-1 h-1 bg-emerald-500 rounded-full" />
                    <span className="text-[8px] font-black text-emerald-500 uppercase">Tracked</span>
                </div>
            </div>
            <div className="space-y-1">
                <div className="text-sm font-black text-white truncate uppercase">{activeCategory.title}</div>
                <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
                    <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${activeCategory.totalProgress}%` }}
                        className="h-full bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.5)]" 
                    />
                </div>
            </div>
        </div>
    );
};

export const RecentActivityWidget = () => {
    const activities = [
        { type: 'lesson', title: 'React Hooks Deep Dive', time: '2h ago' },
        { type: 'note', title: 'State Management Patterns', time: '4h ago' },
        { type: 'mindmap', title: 'Architecture V1', time: '1d ago' }
    ];

    return (
        <div className="space-y-4">
            {activities.map((act, i) => (
                <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-white/[0.02] border border-white/5 group hover:bg-white/5 transition-all cursor-pointer">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-slate-900 border border-white/10 flex items-center justify-center">
                            <BookOpen className="w-3.5 h-3.5 text-slate-500 group-hover:text-indigo-400" />
                        </div>
                        <div className="flex flex-col">
                            <span className="text-[10px] font-bold text-white truncate uppercase tracking-tight">{act.title}</span>
                            <span className="text-[8px] font-black text-slate-600 uppercase">{act.time}</span>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
};
