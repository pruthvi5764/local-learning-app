
import { useAppStore } from "@/store/useAppStore";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import {
    Layout,
    Atom,
    Code,
    Database,
    Server,
    Globe,
    Cpu,
    Layers,
    Terminal,
    Moon,
    Sun,
    User as UserIcon,
    Users,
    LogOut
} from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import { auth } from "@/lib/firebase";

const iconMap: Record<string, any> = {
    Layout, Atom, Code, Database, Server, Globe, Cpu, Layers, Terminal
};

interface SidebarProps {
    onNavigate?: () => void;
}

export function Sidebar({ onNavigate }: SidebarProps) {
    const { categories, userProgress, theme, setTheme, setUser } = useAppStore();
    const location = useLocation();
    const navigate = useNavigate();
    const [searchQuery, setSearchQuery] = useState("");

    const toggleTheme = () => {
        const newTheme = theme === 'dark' ? 'light' : 'dark';
        setTheme(newTheme);
        document.documentElement.classList.toggle('dark', newTheme === 'dark');
    };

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

    const filteredCategories = categories.map(cat => ({
        ...cat,
        topics: cat.topics.filter(t =>
            t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            cat.title.toLowerCase().includes(searchQuery.toLowerCase())
        )
    })).filter(cat => cat.topics.length > 0);

    return (
        <div className="flex h-full flex-col gap-4">
            <div className="flex h-14 items-center border-b px-4 font-bold text-lg tracking-tight">
                <span className="text-primary mr-2">🚀</span> Local Learn
            </div>

            <div className="px-4 py-2">
                <Input
                    placeholder="Search topics..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="mb-4"
                />
                <div className="mb-2 flex items-center justify-between text-sm font-medium">
                    <span>Level {userProgress.level}</span>
                    <span className="text-muted-foreground">{userProgress.xp} XP</span>
                </div>
                <Progress value={(userProgress.xp % 100)} className="h-2" />
            </div>

            <ScrollArea className="flex-1 px-2">
                <div className="space-y-1 p-2">
                    <Link to="/" onClick={onNavigate}>
                        <Button
                            variant={location.pathname === "/" ? "secondary" : "ghost"}
                            className="w-full justify-start"
                        >
                            <Layout className="mr-2 h-4 w-4" />
                            Dashboard
                        </Button>
                    </Link>

                    <Link to="/feed" onClick={onNavigate}>
                        <Button
                            variant={location.pathname === "/feed" ? "secondary" : "ghost"}
                            className="w-full justify-start"
                        >
                            <Users className="mr-2 h-4 w-4" />
                            Community Feed
                        </Button>
                    </Link>

                    <Link to="/profile" onClick={onNavigate}>
                        <Button
                            variant={location.pathname === "/profile" ? "secondary" : "ghost"}
                            className="w-full justify-start"
                        >
                            <UserIcon className="mr-2 h-4 w-4" />
                            My Profile
                        </Button>
                    </Link>

                    <Link to="/groups" onClick={onNavigate}>
                        <Button
                            variant={location.pathname === "/groups" ? "secondary" : "ghost"}
                            className="w-full justify-start"
                        >
                            <Users className="mr-2 h-4 w-4" />
                            Study Groups
                        </Button>
                    </Link>

                    <div className="my-2">
                        <h4 className="mb-1 px-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Learning Path
                        </h4>
                        {filteredCategories.map((category) => {
                            const Icon = iconMap[category.icon] || Code;
                            const isActive = location.pathname.includes(`/category/${category.id}`);

                            return (
                                <div key={category.id} className="mb-2">
                                    <Link
                                        to={`/category/${category.id}`}
                                        onClick={onNavigate}
                                    >
                                        <Button
                                            variant={isActive ? "secondary" : "ghost"}
                                            className={cn(
                                                "w-full justify-start mb-1",
                                                isActive && "bg-secondary/50"
                                            )}
                                        >
                                            <Icon className="mr-2 h-4 w-4" />
                                            <span className="truncate">{category.title}</span>
                                            {category.totalProgress > 0 && (
                                                <span className="ml-auto text-xs text-muted-foreground">
                                                    {category.totalProgress}%
                                                </span>
                                            )}
                                        </Button>
                                    </Link>
                                    {searchQuery && (
                                        <div className="ml-4 border-l pl-2 space-y-1">
                                            {category.topics.map(topic => (
                                                <Link
                                                    key={topic.id}
                                                    to={`/category/${category.id}/topic/${topic.id}`}
                                                    onClick={onNavigate}
                                                >
                                                    <Button variant="ghost" size="sm" className="w-full justify-start h-8 text-xs">
                                                        {topic.title}
                                                    </Button>
                                                </Link>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            </ScrollArea>

            <div className="mt-auto border-t p-4 space-y-2">
                <Button variant="ghost" className="w-full justify-start" onClick={toggleTheme}>
                    {theme === 'dark' ? <Sun className="mr-2 h-4 w-4" /> : <Moon className="mr-2 h-4 w-4" />}
                    {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
                </Button>

                <Button variant="ghost" className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10" onClick={handleLogout}>
                    <LogOut className="mr-2 h-4 w-4" />
                    Sign Out
                </Button>
            </div>
        </div>
    );
}
