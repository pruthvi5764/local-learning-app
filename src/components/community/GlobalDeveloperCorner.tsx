import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import CommunityFeed from "@/pages/CommunityFeed";
import { CircuitBoard } from "lucide-react";

interface GlobalDeveloperCornerProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    defaultTab?: "feed" | "squads" | "groups" | "reels";
}

export function GlobalDeveloperCorner({ open, onOpenChange, defaultTab = "feed" }: GlobalDeveloperCornerProps) {
    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent side="right" className="w-full sm:max-w-[85vw] md:max-w-[75vw] lg:max-w-[60vw] bg-slate-950 border-l border-white/10 p-0 overflow-hidden flex flex-col">
                <SheetHeader className="px-6 py-4 border-b border-white/10 bg-slate-900/50">
                    <SheetTitle className="flex items-center gap-2 text-white">
                        <CircuitBoard className="h-5 w-5 text-indigo-400" />
                        Global Developer Corner
                    </SheetTitle>
                    <SheetDescription className="text-slate-400">
                        Access the Nexus Hub from anywhere. Find squads and join study groups.
                    </SheetDescription>
                </SheetHeader>

                <div className="flex-1 overflow-y-auto bg-slate-950 p-4">
                    <div className="max-w-4xl mx-auto">
                        {/* We reuse the GroupsView but might need to adjust its padding via CSS or wrapper */}
                        <CommunityFeed defaultTab={defaultTab} />
                    </div>
                </div>
            </SheetContent>
        </Sheet>
    );
}
