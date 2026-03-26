// Study Groups Component
// Collaborative learning interface

import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
    Users,
    Plus,
    Calendar,
    MessageSquare,
    BookOpen,
    Star,
    Clock,
    UserPlus
} from 'lucide-react';
import {
    useCollaborativeStore,
    type StudyGroup,
    type SharedSession
} from '@/lib/collaborative-service';

export function StudyGroupsHub() {
    const [activeTab, setActiveTab] = useState('my-groups');
    const [newGroupName, setNewGroupName] = useState('');
    const [selectedGroup, setSelectedGroup] = useState<StudyGroup | null>(null);

    const {
        groups,
        sessions,
        createGroup,
        joinGroup,
        createSession,
        getMyGroups,
        getUpcomingSessions,
        getGroupActivities
    } = useCollaborativeStore();

    const userId = 'current_user'; // Would come from auth
    const myGroups = getMyGroups(userId);

    const handleCreateGroup = () => {
        if (!newGroupName.trim()) return;

        createGroup({
            name: newGroupName,
            description: 'Study together and ace the exam!',
            examId: 'exam_1',
            createdBy: userId,
            isPublic: true,
            maxMembers: 10,
            tags: ['study', 'collaboration']
        });

        setNewGroupName('');
    };

    const handleCreateSession = (groupId: string) => {
        createSession({
            groupId,
            type: 'study',
            title: 'Group Study Session',
            description: 'Let\'s study together!',
            duration: 60,
            participants: [userId],
            createdBy: userId
        });
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <Card className="bg-gradient-to-br from-purple-900/50 to-blue-900/50 border-purple-700 p-6">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="p-3 rounded-lg bg-purple-500/20">
                            <Users className="h-8 w-8 text-purple-400" />
                        </div>
                        <div>
                            <h1 className="text-3xl font-bold text-white">Study Groups</h1>
                            <p className="text-purple-200">Learn together, achieve together</p>
                        </div>
                    </div>
                    <div className="text-right">
                        <p className="text-sm text-purple-200">Your Groups</p>
                        <p className="text-3xl font-bold text-white">{myGroups.length}</p>
                    </div>
                </div>
            </Card>

            {/* Tabs */}
            <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="my-groups">My Groups</TabsTrigger>
                    <TabsTrigger value="discover">Discover</TabsTrigger>
                    <TabsTrigger value="sessions">Sessions</TabsTrigger>
                </TabsList>

                {/* My Groups */}
                <TabsContent value="my-groups" className="space-y-4">
                    {/* Create Group */}
                    <Card className="bg-slate-900 border-slate-700 p-4">
                        <div className="flex gap-2">
                            <Input
                                value={newGroupName}
                                onChange={(e) => setNewGroupName(e.target.value)}
                                placeholder="Create a new study group..."
                                className="flex-1 bg-slate-800 border-slate-600 text-white"
                                onKeyPress={(e) => e.key === 'Enter' && handleCreateGroup()}
                            />
                            <Button onClick={handleCreateGroup}>
                                <Plus className="h-4 w-4 mr-2" />
                                Create
                            </Button>
                        </div>
                    </Card>

                    {/* Groups List */}
                    {myGroups.length === 0 ? (
                        <Card className="bg-slate-900 border-slate-700 p-12 text-center">
                            <Users className="h-16 w-16 text-slate-600 mx-auto mb-4" />
                            <h3 className="text-xl font-semibold text-white mb-2">
                                No Study Groups Yet
                            </h3>
                            <p className="text-slate-400 mb-6">
                                Create or join a study group to collaborate with peers
                            </p>
                        </Card>
                    ) : (
                        <div className="grid md:grid-cols-2 gap-4">
                            {myGroups.map((group) => (
                                <Card
                                    key={group.id}
                                    className="bg-slate-900 border-slate-700 p-6 hover:border-purple-500 transition-all cursor-pointer"
                                    onClick={() => setSelectedGroup(group)}
                                >
                                    <div className="flex items-start justify-between mb-3">
                                        <div>
                                            <h3 className="text-lg font-semibold text-white mb-1">
                                                {group.name}
                                            </h3>
                                            <p className="text-sm text-slate-400">{group.description}</p>
                                        </div>
                                        <Badge variant="outline">
                                            {group.members.length}/{group.maxMembers}
                                        </Badge>
                                    </div>

                                    <div className="flex items-center gap-4 text-sm text-slate-400 mb-3">
                                        <span className="flex items-center gap-1">
                                            <Users className="h-4 w-4" />
                                            {group.members.length} members
                                        </span>
                                        <span className="flex items-center gap-1">
                                            <Calendar className="h-4 w-4" />
                                            {getUpcomingSessions(group.id).length} sessions
                                        </span>
                                    </div>

                                    <div className="flex flex-wrap gap-2">
                                        {group.tags.map((tag, idx) => (
                                            <Badge key={idx} variant="outline" className="text-xs">
                                                {tag}
                                            </Badge>
                                        ))}
                                    </div>
                                </Card>
                            ))}
                        </div>
                    )}
                </TabsContent>

                {/* Discover Groups */}
                <TabsContent value="discover">
                    <Card className="bg-slate-900 border-slate-700 p-12 text-center">
                        <Users className="h-16 w-16 text-slate-600 mx-auto mb-4" />
                        <h3 className="text-xl font-semibold text-white mb-2">
                            Discover Study Groups
                        </h3>
                        <p className="text-slate-400 mb-6">
                            Find and join public study groups
                        </p>
                        <Button>
                            <UserPlus className="h-4 w-4 mr-2" />
                            Browse Groups
                        </Button>
                    </Card>
                </TabsContent>

                {/* Sessions */}
                <TabsContent value="sessions" className="space-y-4">
                    {myGroups.map((group) => {
                        const upcomingSessions = getUpcomingSessions(group.id);
                        if (upcomingSessions.length === 0) return null;

                        return (
                            <Card key={group.id} className="bg-slate-900 border-slate-700 p-6">
                                <h3 className="text-lg font-semibold text-white mb-4">
                                    {group.name}
                                </h3>
                                <div className="space-y-3">
                                    {upcomingSessions.map((session) => (
                                        <div
                                            key={session.id}
                                            className="flex items-center justify-between p-3 bg-slate-800 rounded-lg"
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className="p-2 rounded-lg bg-blue-500/20">
                                                    <Calendar className="h-5 w-5 text-blue-400" />
                                                </div>
                                                <div>
                                                    <p className="font-medium text-white">{session.title}</p>
                                                    <p className="text-sm text-slate-400">
                                                        {session.duration} minutes • {session.participants.length} participants
                                                    </p>
                                                </div>
                                            </div>
                                            <Button size="sm">Join</Button>
                                        </div>
                                    ))}
                                </div>
                            </Card>
                        );
                    })}

                    {myGroups.every(g => getUpcomingSessions(g.id).length === 0) && (
                        <Card className="bg-slate-900 border-slate-700 p-12 text-center">
                            <Calendar className="h-16 w-16 text-slate-600 mx-auto mb-4" />
                            <h3 className="text-xl font-semibold text-white mb-2">
                                No Upcoming Sessions
                            </h3>
                            <p className="text-slate-400">
                                Create a session to study with your group
                            </p>
                        </Card>
                    )}
                </TabsContent>
            </Tabs>

            {/* Group Detail Modal (simplified) */}
            {selectedGroup && (
                <Card className="bg-slate-900 border-slate-700 p-6">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-2xl font-bold text-white">{selectedGroup.name}</h2>
                        <Button variant="outline" onClick={() => setSelectedGroup(null)}>
                            Close
                        </Button>
                    </div>

                    <div className="grid md:grid-cols-3 gap-6">
                        {/* Members */}
                        <Card className="bg-slate-800 border-slate-700 p-4">
                            <h3 className="font-semibold text-white mb-3 flex items-center gap-2">
                                <Users className="h-5 w-5" />
                                Members ({selectedGroup.members.length})
                            </h3>
                            <div className="space-y-2">
                                {selectedGroup.members.map((member) => (
                                    <div key={member.id} className="flex items-center justify-between">
                                        <span className="text-sm text-slate-300">{member.name}</span>
                                        <Badge variant="outline" className="text-xs">
                                            {member.role}
                                        </Badge>
                                    </div>
                                ))}
                            </div>
                        </Card>

                        {/* Activities */}
                        <Card className="bg-slate-800 border-slate-700 p-4 md:col-span-2">
                            <h3 className="font-semibold text-white mb-3 flex items-center gap-2">
                                <MessageSquare className="h-5 w-5" />
                                Recent Activity
                            </h3>
                            <div className="space-y-2">
                                {getGroupActivities(selectedGroup.id, 5).map((activity) => (
                                    <div key={activity.id} className="text-sm text-slate-300">
                                        {activity.description}
                                        <span className="text-xs text-slate-500 ml-2">
                                            {new Date(activity.timestamp).toLocaleDateString()}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </Card>
                    </div>

                    <div className="mt-6 flex gap-3">
                        <Button onClick={() => handleCreateSession(selectedGroup.id)}>
                            <Calendar className="h-4 w-4 mr-2" />
                            Schedule Session
                        </Button>
                        <Button variant="outline">
                            <BookOpen className="h-4 w-4 mr-2" />
                            Shared Notes
                        </Button>
                    </div>
                </Card>
            )}
        </div>
    );
}
