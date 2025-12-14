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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { generateRoadmap } from "@/lib/ai-service";
import { useAppStore } from "@/store/useAppStore";

export function CreatePathDialog({ trigger }: { trigger?: React.ReactNode }) {
    const [open, setOpen] = useState(false);
    const [topic, setTopic] = useState("");
    const [level, setLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const { addCategory } = useAppStore();

    const handleGenerate = async () => {
        if (!topic.trim()) return;

        setLoading(true);
        setError(null);

        try {
            const newCategory = await generateRoadmap(topic, level);
            addCategory(newCategory);
            setOpen(false);
            setTopic("");
            setLevel('beginner');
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
                {trigger ? trigger : (
                    <Button variant="outline" className="gap-2 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-900 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-all shadow-sm hover:shadow-md rounded-xl h-12 px-6">
                        <Plus className="h-4 w-4" />
                        New Learning Path
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Create Learning Path</DialogTitle>
                    <DialogDescription>
                        Enter a topic and select your experience level. AI will generate a tailored roadmap.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="flex flex-col gap-2">
                        <label className="text-sm font-medium">Topic</label>
                        <Input
                            id="topic"
                            placeholder="e.g. Python, Machine Learning, Cooking..."
                            value={topic}
                            onChange={(e) => setTopic(e.target.value)}
                            disabled={loading}
                            onKeyDown={(e) => e.key === "Enter" && handleGenerate()}
                        />
                    </div>

                    <div className="flex flex-col gap-2">
                        <label className="text-sm font-medium">Difficulty Level</label>
                        <Select
                            value={level}
                            onValueChange={(val: 'beginner' | 'intermediate' | 'advanced') => setLevel(val)}
                            disabled={loading}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Select level" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="beginner">
                                    <div className="flex items-center gap-2">
                                        <div className="h-2 w-2 rounded-full bg-green-500" />
                                        <span>Beginner (Start form zero)</span>
                                    </div>
                                </SelectItem>
                                <SelectItem value="intermediate">
                                    <div className="flex items-center gap-2">
                                        <div className="h-2 w-2 rounded-full bg-yellow-500" />
                                        <span>Intermediate (Practical skills)</span>
                                    </div>
                                </SelectItem>
                                <SelectItem value="advanced">
                                    <div className="flex items-center gap-2">
                                        <div className="h-2 w-2 rounded-full bg-red-500" />
                                        <span>Advanced (Expert topics)</span>
                                    </div>
                                </SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {error && <p className="text-sm text-destructive">{error}</p>}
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
