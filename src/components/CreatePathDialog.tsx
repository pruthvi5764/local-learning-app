import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { generateRoadmap } from "@/lib/ai-service";
import { useAppStore } from "@/store/useAppStore";

export function CreatePathDialog() {
    const [open, setOpen] = useState(false);
    const [topic, setTopic] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const { addCategory } = useAppStore();

    const handleGenerate = async () => {
        if (!topic.trim()) return;

        setLoading(true);
        setError(null);

        try {
            const newCategory = await generateRoadmap(topic);
            addCategory(newCategory);
            setOpen(false);
            setTopic("");
        } catch (err) {
            console.error(err);
            setError("Failed to generate roadmap. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button className="gap-2">
                    <Plus className="h-4 w-4" />
                    New Learning Path
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Create Learning Path</DialogTitle>
                    <DialogDescription>
                        Enter a topic you want to learn, and AI will generate a structured roadmap for you.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="flex flex-col gap-2">
                        <Input
                            id="topic"
                            placeholder="e.g. Python, Machine Learning, Cooking..."
                            value={topic}
                            onChange={(e) => setTopic(e.target.value)}
                            disabled={loading}
                            onKeyDown={(e) => e.key === "Enter" && handleGenerate()}
                        />
                        {error && <p className="text-sm text-destructive">{error}</p>}
                    </div>
                </div>
                <DialogFooter>
                    <Button onClick={handleGenerate} disabled={loading || !topic.trim()}>
                        {loading ? "Generating Roadmap..." : "Generate Path"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
