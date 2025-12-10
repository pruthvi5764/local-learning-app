
import { useAppStore } from "@/store/useAppStore";
import { auth } from "@/lib/firebase";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { LogOut, User as UserIcon, Shield } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { AISettings } from "@/components/AISettings";

export default function Profile() {
    const { user, userProgress, setUser } = useAppStore();
    const navigate = useNavigate();

    const handleLogout = async () => {
        try {
            await auth.signOut();
            setUser(null);
            navigate("/login");
        } catch (error) {
            console.error("Logout failed", error);
        }
    };

    if (!user) return null;

    return (
        <div className="h-full overflow-y-auto w-full p-4 md:p-8 pt-16 md:pt-8">
            <div className="container max-w-2xl mx-auto space-y-6">
                <h1 className="text-3xl font-bold tracking-tight">My Profile</h1>

                {/* User Info Card */}
                <Card>
                    <CardHeader className="flex flex-row items-center gap-4 space-y-0">
                        <Avatar className="h-16 w-16">
                            <AvatarImage src={user.photoURL || undefined} />
                            <AvatarFallback className="text-lg">
                                {user.displayName ? user.displayName[0].toUpperCase() : <UserIcon />}
                            </AvatarFallback>
                        </Avatar>
                        <div className="flex flex-col">
                            <CardTitle>{user.displayName || "Learning Hero"}</CardTitle>
                            <CardDescription>{user.email}</CardDescription>
                        </div>
                    </CardHeader>
                    <CardContent className="grid gap-4">
                        <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/50">
                            <div className="flex items-center gap-2">
                                <Shield className="w-5 h-5 text-primary" />
                                <span className="font-medium">Current Level</span>
                            </div>
                            <span className="text-xl font-bold">{userProgress.level}</span>
                        </div>

                        <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/50">
                            <div className="text-sm text-muted-foreground">Total XP</div>
                            <div className="font-bold">{userProgress.xp}</div>
                        </div>

                        <Button variant="destructive" className="w-full mt-4" onClick={handleLogout}>
                            <LogOut className="mr-2 h-4 w-4" />
                            Sign Out
                        </Button>
                    </CardContent>
                </Card>
                <AISettings />
            </div>
        </div>
    );
}
