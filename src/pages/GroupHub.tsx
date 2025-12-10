
import { useState, useEffect, useRef } from 'react';
import { useGroupStore } from '@/store/useGroupStore';
import { useAppStore } from '@/store/useAppStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Send, Users, FileText, Phone, PhoneOff, Copy } from 'lucide-react';

export default function GroupHub() {
    const { user } = useAppStore();
    const {
        currentGroup,
        messages,
        createGroup,
        joinGroup,
        leaveGroup,
        sendMessage,
        updateSharedNotes,
        setVoiceUrl,
        isLoading,
        error
    } = useGroupStore();

    const [inputCode, setInputCode] = useState("");
    const [msgInput, setMsgInput] = useState("");
    const [isVoiceActive, setIsVoiceActive] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);

    // Auto-scroll chat
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages]);

    const handleCreate = async () => {
        if (!inputCode.trim()) return;
        await createGroup(inputCode);
    };

    const handleJoin = async () => {
        if (!inputCode.trim()) return;
        await joinGroup(inputCode);
    };

    const handleSend = async (e?: React.FormEvent) => {
        e?.preventDefault();
        if (!msgInput.trim()) return;
        await sendMessage(msgInput);
        setMsgInput("");
    };

    const toggleVoice = async () => {
        if (isVoiceActive) {
            setIsVoiceActive(false);
            // In a real app, destroy Jitsi instance
        } else {
            // Generate a Jitsi room
            const roomName = `local-learn-${currentGroup?.id}`;
            const url = `https://meet.jit.si/${roomName}`;
            await setVoiceUrl(url);
            setIsVoiceActive(true);
            window.open(url, '_blank', 'width=800,height=600');
        }
    };

    if (!currentGroup) {
        return (
            <div className="flex flex-col items-center justify-center h-full p-4 space-y-8 animate-in fade-in">
                <div className="text-center max-w-lg space-y-2">
                    <h1 className="text-4xl font-bold tracking-tight">Social Learning Hub</h1>
                    <p className="text-muted-foreground text-lg">
                        Collaborate with friends in real-time. Share notes, chat, and learn together.
                    </p>
                </div>

                <div className="grid gap-8 md:grid-cols-2 w-full max-w-4xl">
                    <Card>
                        <CardHeader>
                            <CardTitle>Create a Group</CardTitle>
                            <CardDescription>Start a new study squad.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <Input
                                placeholder="Give your group a name..."
                                value={inputCode}
                                onChange={e => setInputCode(e.target.value)}
                            />
                            <Button className="w-full" onClick={handleCreate} disabled={isLoading}>
                                {isLoading ? "Creating..." : "Create Group"}
                            </Button>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Join by ID</CardTitle>
                            <CardDescription>Enter a Group ID to join.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <Input
                                placeholder="Paste Group ID here..."
                                value={inputCode}
                                onChange={e => setInputCode(e.target.value)}
                            />
                            <Button variant="secondary" className="w-full" onClick={handleJoin} disabled={isLoading}>
                                {isLoading ? "Joining..." : "Join Group"}
                            </Button>
                        </CardContent>
                    </Card>
                </div>

                {error && <p className="text-destructive font-medium">{error}</p>}
            </div>
        );
    }

    return (
        <div className="flex h-full overflow-hidden">
            {/* Sidebar */}
            <div className="w-64 border-r bg-card flex flex-col p-4 space-y-4 hidden md:flex">
                <div>
                    <h2 className="font-bold text-xl truncate">{currentGroup.name}</h2>
                    <div className="flex items-center text-xs text-muted-foreground mt-1 gap-1 cursor-pointer" onClick={() => navigator.clipboard.writeText(currentGroup.id)}>
                        ID: {currentGroup.id.slice(0, 8)}... <Copy className="h-3 w-3" />
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto">
                    <h3 className="text-xs font-semibold text-muted-foreground uppercase mb-2">Members</h3>
                    <div className="space-y-2">
                        {currentGroup.members.map((uid, i) => (
                            <div key={i} className="flex items-center gap-2 text-sm">
                                <Avatar className="h-6 w-6">
                                    <AvatarFallback>{uid[0].toUpperCase()}</AvatarFallback>
                                </Avatar>
                                <span>{uid === user?.uid ? "You" : "Member"}</span>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="border-t pt-4 space-y-2">
                    <Button
                        variant={isVoiceActive ? "destructive" : "default"}
                        className="w-full"
                        onClick={toggleVoice}
                    >
                        {isVoiceActive ? <PhoneOff className="mr-2 h-4 w-4" /> : <Phone className="mr-2 h-4 w-4" />}
                        {isVoiceActive ? "End Call" : "Start Voice"}
                    </Button>
                    <Button variant="outline" className="w-full" onClick={leaveGroup}>
                        Leave Group
                    </Button>
                </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 flex flex-col min-w-0">
                <Tabs defaultValue="chat" className="flex-1 flex flex-col">
                    <div className="border-b px-4 py-2 flex items-center justify-between">
                        <TabsList>
                            <TabsTrigger value="chat"><Users className="mr-2 h-4 w-4" /> Chat</TabsTrigger>
                            <TabsTrigger value="notes"><FileText className="mr-2 h-4 w-4" /> Shared Notes</TabsTrigger>
                        </TabsList>
                        {/* Mobile Header stuff could go here */}
                    </div>

                    <TabsContent value="chat" className="flex-1 flex flex-col m-0 p-0 overflow-hidden">
                        <div className="flex-1 overflow-y-auto p-4 space-y-4">
                            {messages.map((msg) => (
                                <div key={msg.id} className={`flex flex-col ${msg.senderId === user?.uid ? 'items-end' : 'items-start'}`}>
                                    <div className={`max-w-[80%] rounded-lg p-3 ${msg.senderId === user?.uid ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                                        <p className="text-xs opacity-70 mb-1">{msg.senderName}</p>
                                        <p className="text-sm">{msg.text}</p>
                                    </div>
                                    <span className="text-[10px] text-muted-foreground mt-1">
                                        {new Date(msg.timestamp?.toDate()).toLocaleTimeString()}
                                    </span>
                                </div>
                            ))}
                            <div ref={scrollRef} />
                        </div>
                        <div className="p-4 border-t bg-background">
                            <form className="flex gap-2" onSubmit={handleSend}>
                                <Input
                                    value={msgInput}
                                    onChange={e => setMsgInput(e.target.value)}
                                    placeholder="Type a message..."
                                    className="flex-1"
                                />
                                <Button type="submit" size="icon">
                                    <Send className="h-4 w-4" />
                                </Button>
                            </form>
                        </div>
                    </TabsContent>

                    <TabsContent value="notes" className="flex-1 m-0 p-4 h-full">
                        <textarea
                            className="w-full h-full resize-none p-4 rounded-md border bg-card focus:outline-none focus:ring-2 focus:ring-primary font-mono text-sm"
                            placeholder="Type here to collaborate on notes..."
                            value={currentGroup.sharedNotes || ""}
                            onChange={(e) => updateSharedNotes(e.target.value)}
                        />
                    </TabsContent>
                </Tabs>
            </div>
        </div>
    );
}
