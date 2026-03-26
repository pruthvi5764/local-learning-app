// Share Exam Dialog Component
// Allow users to share their exams with the community

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Share2, X, Plus } from 'lucide-react';

interface ShareExamDialogProps {
    isOpen: boolean;
    onClose: () => void;
    examName: string;
    examId: string;
    onShare?: (data: ShareExamData) => void;
}

export interface ShareExamData {
    title: string;
    description: string;
    tags: string[];
    difficulty: 'easy' | 'medium' | 'hard';
    isPublic: boolean;
}

export function ShareExamDialog({
    isOpen,
    onClose,
    examName,
    examId,
    onShare
}: ShareExamDialogProps) {
    const [title, setTitle] = useState(examName);
    const [description, setDescription] = useState('');
    const [tags, setTags] = useState<string[]>([]);
    const [tagInput, setTagInput] = useState('');
    const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
    const [isPublic, setIsPublic] = useState(true);

    const handleAddTag = () => {
        if (tagInput.trim() && tags.length < 10) {
            setTags([...tags, tagInput.trim()]);
            setTagInput('');
        }
    };

    const handleRemoveTag = (index: number) => {
        setTags(tags.filter((_, i) => i !== index));
    };

    const handleShare = () => {
        if (title.trim() && description.trim()) {
            onShare?.({
                title: title.trim(),
                description: description.trim(),
                tags,
                difficulty,
                isPublic
            });
            onClose();
        }
    };

    const getDifficultyColor = (diff: string) => {
        switch (diff) {
            case 'easy': return 'bg-green-500/20 text-green-300 border-green-500/30';
            case 'medium': return 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30';
            case 'hard': return 'bg-red-500/20 text-red-300 border-red-500/30';
            default: return 'bg-slate-500/20 text-slate-300 border-slate-500/30';
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-2xl bg-slate-900 border-slate-700">
                <DialogHeader>
                    <DialogTitle className="text-2xl font-bold text-white flex items-center gap-2">
                        <Share2 className="h-6 w-6" />
                        Share Exam with Community
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-6 py-4">
                    {/* Title */}
                    <div>
                        <label className="text-sm text-slate-400 mb-2 block">
                            Exam Title *
                        </label>
                        <Input
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="Enter a descriptive title..."
                            className="bg-white/5 border-white/10 text-white"
                        />
                    </div>

                    {/* Description */}
                    <div>
                        <label className="text-sm text-slate-400 mb-2 block">
                            Description *
                        </label>
                        <Textarea
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Describe what makes this exam useful..."
                            className="bg-white/5 border-white/10 text-white min-h-[120px]"
                        />
                    </div>

                    {/* Difficulty */}
                    <div>
                        <label className="text-sm text-slate-400 mb-2 block">
                            Difficulty Level
                        </label>
                        <div className="flex gap-2">
                            {(['easy', 'medium', 'hard'] as const).map((diff) => (
                                <Button
                                    key={diff}
                                    variant={difficulty === diff ? 'default' : 'outline'}
                                    size="sm"
                                    onClick={() => setDifficulty(diff)}
                                    className={difficulty === diff ? getDifficultyColor(diff) : ''}
                                >
                                    {diff.charAt(0).toUpperCase() + diff.slice(1)}
                                </Button>
                            ))}
                        </div>
                    </div>

                    {/* Tags */}
                    <div>
                        <label className="text-sm text-slate-400 mb-2 block">
                            Tags (up to 10)
                        </label>
                        <div className="flex gap-2 mb-3">
                            <Input
                                value={tagInput}
                                onChange={(e) => setTagInput(e.target.value)}
                                onKeyPress={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault();
                                        handleAddTag();
                                    }
                                }}
                                placeholder="Add tags (e.g., JEE, Physics, Calculus)..."
                                className="bg-white/5 border-white/10 text-white flex-1"
                                disabled={tags.length >= 10}
                            />
                            <Button
                                onClick={handleAddTag}
                                disabled={!tagInput.trim() || tags.length >= 10}
                                size="icon"
                            >
                                <Plus className="h-4 w-4" />
                            </Button>
                        </div>

                        {/* Tag List */}
                        {tags.length > 0 && (
                            <div className="flex flex-wrap gap-2">
                                {tags.map((tag, index) => (
                                    <Badge
                                        key={index}
                                        variant="outline"
                                        className="text-sm pr-1"
                                    >
                                        {tag}
                                        <button
                                            onClick={() => handleRemoveTag(index)}
                                            className="ml-2 hover:text-red-400"
                                        >
                                            <X className="h-3 w-3" />
                                        </button>
                                    </Badge>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Visibility */}
                    <div className="flex items-center gap-3 p-4 bg-white/5 rounded-lg border border-white/10">
                        <input
                            type="checkbox"
                            id="isPublic"
                            checked={isPublic}
                            onChange={(e) => setIsPublic(e.target.checked)}
                            className="w-4 h-4"
                        />
                        <label htmlFor="isPublic" className="text-sm text-slate-300 cursor-pointer">
                            Make this exam publicly visible in the community
                        </label>
                    </div>
                </div>

                {/* Actions */}
                <div className="flex gap-3 pt-4 border-t border-slate-700">
                    <Button
                        onClick={handleShare}
                        disabled={!title.trim() || !description.trim()}
                        className="flex-1"
                    >
                        <Share2 className="h-4 w-4 mr-2" />
                        Share Exam
                    </Button>
                    <Button variant="outline" onClick={onClose}>
                        Cancel
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
