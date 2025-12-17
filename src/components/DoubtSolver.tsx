import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loader2, Send } from "lucide-react";
import ReactMarkdown from "react-markdown";

interface Message {
    role: "user" | "ai";
    content: string;
}

interface DoubtSolverProps {
    topicTitle: string;
    contextContent: string;
    personalNotes?: string;
    codeContext?: string;
    topicId?: string;
    subTopicId?: string;
}

export function DoubtSolver({ topicTitle, contextContent, personalNotes, codeContext }: DoubtSolverProps) {
    const [messages, setMessages] = useState<Message[]>([
        { role: "ai", content: `Hi! I'm your AI tutor. Ask me anything about **${topicTitle}**!` }
    ]);
    const [input, setInput] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    // We'll lazy import the service to avoid circular deps if any
    const handleSend = async () => {
        if (!input.trim()) return;

        const userMsg = input;
        setInput("");
        setMessages(prev => [...prev, { role: "user", content: userMsg }]);
        setIsLoading(true);

        try {
            // Dynamic import or passed prop would be cleaner, but direct import fits this app structure
            const { resolveDoubt } = await import("@/lib/ai-service");
            const answer = await resolveDoubt(topicTitle, contextContent, userMsg, personalNotes, codeContext);
            setMessages(prev => [...prev, { role: "ai", content: answer }]);
        } catch (error) {
            setMessages(prev => [...prev, { role: "ai", content: "Sorry, I couldn't solve that doubt right now." }]);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex flex-col h-full w-full bg-card">
            <ScrollArea className="flex-1 p-6">
                <div className="space-y-6">
                    {messages.map((m, i) => (
                        <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                            <div
                                className={`max-w-[80%] rounded-lg p-4 ${m.role === 'user'
                                    ? 'bg-primary text-primary-foreground'
                                    : 'bg-muted'
                                    }`}
                            >
                                <div className="prose prose-sm dark:prose-invert max-w-none">
                                    <ReactMarkdown>{m.content}</ReactMarkdown>
                                </div>
                            </div>
                        </div>
                    ))}
                    {isLoading && (
                        <div className="flex justify-start">
                            <div className="bg-muted rounded-lg p-4">
                                <Loader2 className="w-5 h-5 animate-spin" />
                            </div>
                        </div>
                    )}
                </div>
            </ScrollArea>

            <div className="p-4 border-t gap-2 flex">
                <Input
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    placeholder="Ask a doubt..."
                    onKeyDown={e => e.key === 'Enter' && handleSend()}
                    className="flex-1"
                />
                <Button size="icon" onClick={handleSend} disabled={isLoading}>
                    <Send className="w-4 h-4" />
                </Button>
            </div>
        </div>
    );
}
