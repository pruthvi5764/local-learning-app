import { Outlet, Link, useLocation } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Menu, Users, User, Home } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { SetupCompanion } from "@/components/setup/SetupCompanion";

export function AppLayout() {
    const [isMobileOpen, setIsMobileOpen] = useState(false);
    const [isDesktopCollapsed, setIsDesktopCollapsed] = useState(false);
    const location = useLocation();

    return (
        <div className="flex h-screen w-full bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-50 overflow-hidden transition-colors duration-300">

            {/* Desktop Sidebar (Hidden on Mobile) */}
            <aside className={cn(
                "hidden md:flex flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 transition-all duration-300",
                isDesktopCollapsed ? "w-[70px]" : "w-72"
            )}>
                <Sidebar
                    collapsed={isDesktopCollapsed}
                    onToggleCollapse={() => setIsDesktopCollapsed(!isDesktopCollapsed)}
                />
            </aside>

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col h-full min-w-0 overflow-hidden">
                {/* Mobile Header (Optional: Just simple branding or title if needed, maybe hidden if full screen app feel desired) */}
                {/* <header className="md:hidden p-4 border-b flex items-center justify-between bg-card/80 backdrop-blur">
                   <span className="font-bold">LearnEng</span>
                   <Button variant="ghost" size="icon" onClick={() => setIsMobileOpen(true)}><Menu/></Button>
                </header> */}

                {/* Scrollable Content */}
                <main className={cn(
                    "flex-1 overflow-y-auto",
                    location.pathname.startsWith('/nexus') ? "p-0" : "p-4 md:p-8 pb-24 md:pb-8"
                )}>
                    <Outlet />
                </main>

                {/* Mobile Bottom Navigation Bar */}
                <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-white dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex items-center justify-around px-2 z-50 pb-safe">
                    <Link to="/" className={cn(
                        "flex flex-col items-center gap-1 p-2 rounded-lg transition-colors min-w-[60px]",
                        location.pathname === "/" ? "text-primary" : "text-slate-500"
                    )}>
                        <Home className="h-5 w-5" />
                        <span className="text-[10px] font-medium">Home</span>
                    </Link>

                    {/* Replaced Community link with Nexus link */}
                    <Link to="/nexus" className={cn(
                        "flex flex-col items-center gap-1 p-2 rounded-lg transition-colors min-w-[60px]",
                        location.pathname.startsWith("/nexus") ? "text-primary" : "text-slate-500"
                    )}>
                        <Users className="h-5 w-5" />
                        <span className="text-[10px] font-medium">Nexus</span>
                    </Link>

                    {/* Menu Trigger for Sidebar */}
                    <Sheet open={isMobileOpen} onOpenChange={setIsMobileOpen}>
                        <SheetTrigger asChild>
                            {/* Changed to a regular Button component */}
                            <Button variant="ghost" className="flex flex-col items-center gap-1 p-2 min-w-[60px] text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-900">
                                <Menu className="h-5 w-5" />
                                <span className="text-[10px] font-medium">Menu</span>
                            </Button>
                        </SheetTrigger>
                        <SheetContent side="left" className="p-0 w-72 border-r border-slate-200 dark:border-slate-800 shadow-none bg-white dark:bg-slate-950 z-[100]">
                            <Sidebar
                                onNavigate={() => setIsMobileOpen(false)}
                            />
                        </SheetContent>
                    </Sheet>

                    <Link to="/profile" className={cn(
                        "flex flex-col items-center gap-1 p-2 rounded-lg transition-colors min-w-[60px]",
                        location.pathname === "/profile" ? "text-primary" : "text-slate-500"
                    )}>
                        <User className="h-5 w-5" />
                        <span className="text-[10px] font-medium">Profile</span>
                    </Link>
                </nav>
            </div>
            {/* Setup Companion Floating Widget */}
            <SetupCompanion />
        </div>
    );
}
