// Collaborative Learning Service
// Study groups, peer learning, and shared sessions

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface StudyGroup {
    id: string;
    name: string;
    description: string;
    examId: string;
    createdBy: string;
    members: GroupMember[];
    createdAt: Date;
    isPublic: boolean;
    maxMembers: number;
    tags: string[];
}

export interface GroupMember {
    id: string;
    name: string;
    role: 'owner' | 'moderator' | 'member';
    joinedAt: Date;
    contributionScore: number;
    avatar?: string;
}

export interface SharedSession {
    id: string;
    groupId: string;
    type: 'study' | 'quiz' | 'discussion' | 'teaching';
    title: string;
    description: string;
    scheduledAt?: Date;
    duration: number; // minutes
    participants: string[];
    status: 'scheduled' | 'active' | 'completed' | 'cancelled';
    createdBy: string;
    createdAt: Date;
}

export interface PeerTeaching {
    id: string;
    teacherId: string;
    studentId: string;
    topic: string;
    status: 'requested' | 'accepted' | 'in-progress' | 'completed';
    rating?: number;
    feedback?: string;
    createdAt: Date;
    completedAt?: Date;
}

export interface CollaborativeNote {
    id: string;
    groupId: string;
    topic: string;
    content: string;
    contributors: { userId: string; contribution: string; timestamp: Date }[];
    version: number;
    lastModified: Date;
    isLocked: boolean;
}

export interface GroupActivity {
    id: string;
    groupId: string;
    type: 'member_joined' | 'session_created' | 'note_shared' | 'achievement_unlocked';
    description: string;
    userId: string;
    timestamp: Date;
}

interface CollaborativeState {
    groups: StudyGroup[];
    sessions: SharedSession[];
    peerTeachings: PeerTeaching[];
    collaborativeNotes: CollaborativeNote[];
    activities: GroupActivity[];

    // Group Management
    createGroup: (group: Omit<StudyGroup, 'id' | 'createdAt' | 'members'>) => string;
    joinGroup: (groupId: string, member: Omit<GroupMember, 'joinedAt' | 'contributionScore'>) => void;
    leaveGroup: (groupId: string, memberId: string) => void;
    updateGroup: (groupId: string, updates: Partial<StudyGroup>) => void;
    getGroup: (groupId: string) => StudyGroup | undefined;
    getMyGroups: (userId: string) => StudyGroup[];

    // Session Management
    createSession: (session: Omit<SharedSession, 'id' | 'createdAt' | 'status'>) => string;
    joinSession: (sessionId: string, userId: string) => void;
    startSession: (sessionId: string) => void;
    endSession: (sessionId: string) => void;
    getUpcomingSessions: (groupId: string) => SharedSession[];

    // Peer Teaching
    requestPeerTeaching: (teaching: Omit<PeerTeaching, 'id' | 'status' | 'createdAt'>) => string;
    acceptPeerTeaching: (teachingId: string) => void;
    completePeerTeaching: (teachingId: string, rating: number, feedback: string) => void;
    getMyTeachingRequests: (userId: string) => PeerTeaching[];

    // Collaborative Notes
    createCollaborativeNote: (note: Omit<CollaborativeNote, 'id' | 'version' | 'lastModified' | 'contributors'>) => string;
    updateCollaborativeNote: (noteId: string, userId: string, content: string) => void;
    getGroupNotes: (groupId: string) => CollaborativeNote[];

    // Activities
    addActivity: (activity: Omit<GroupActivity, 'id' | 'timestamp'>) => void;
    getGroupActivities: (groupId: string, limit?: number) => GroupActivity[];
}

export const useCollaborativeStore = create<CollaborativeState>()(
    persist(
        (set, get) => ({
            groups: [],
            sessions: [],
            peerTeachings: [],
            collaborativeNotes: [],
            activities: [],

            createGroup: (groupData) => {
                const id = `group_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
                const newGroup: StudyGroup = {
                    ...groupData,
                    id,
                    members: [{
                        id: groupData.createdBy,
                        name: 'You',
                        role: 'owner',
                        joinedAt: new Date(),
                        contributionScore: 0
                    }],
                    createdAt: new Date()
                };

                set(state => ({
                    groups: [...state.groups, newGroup]
                }));

                get().addActivity({
                    groupId: id,
                    type: 'member_joined',
                    description: 'Group created',
                    userId: groupData.createdBy
                });

                return id;
            },

            joinGroup: (groupId, memberData) => {
                set(state => ({
                    groups: state.groups.map(group =>
                        group.id === groupId
                            ? {
                                ...group,
                                members: [
                                    ...group.members,
                                    {
                                        ...memberData,
                                        joinedAt: new Date(),
                                        contributionScore: 0
                                    }
                                ]
                            }
                            : group
                    )
                }));

                get().addActivity({
                    groupId,
                    type: 'member_joined',
                    description: `${memberData.name} joined the group`,
                    userId: memberData.id
                });
            },

            leaveGroup: (groupId, memberId) => {
                set(state => ({
                    groups: state.groups.map(group =>
                        group.id === groupId
                            ? {
                                ...group,
                                members: group.members.filter(m => m.id !== memberId)
                            }
                            : group
                    )
                }));
            },

            updateGroup: (groupId, updates) => {
                set(state => ({
                    groups: state.groups.map(group =>
                        group.id === groupId ? { ...group, ...updates } : group
                    )
                }));
            },

            getGroup: (groupId) => {
                return get().groups.find(g => g.id === groupId);
            },

            getMyGroups: (userId) => {
                return get().groups.filter(g =>
                    g.members.some(m => m.id === userId)
                );
            },

            createSession: (sessionData) => {
                const id = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
                const newSession: SharedSession = {
                    ...sessionData,
                    id,
                    status: 'scheduled',
                    createdAt: new Date()
                };

                set(state => ({
                    sessions: [...state.sessions, newSession]
                }));

                get().addActivity({
                    groupId: sessionData.groupId,
                    type: 'session_created',
                    description: `New ${sessionData.type} session: ${sessionData.title}`,
                    userId: sessionData.createdBy
                });

                return id;
            },

            joinSession: (sessionId, userId) => {
                set(state => ({
                    sessions: state.sessions.map(session =>
                        session.id === sessionId
                            ? {
                                ...session,
                                participants: [...session.participants, userId]
                            }
                            : session
                    )
                }));
            },

            startSession: (sessionId) => {
                set(state => ({
                    sessions: state.sessions.map(session =>
                        session.id === sessionId
                            ? { ...session, status: 'active' as const }
                            : session
                    )
                }));
            },

            endSession: (sessionId) => {
                set(state => ({
                    sessions: state.sessions.map(session =>
                        session.id === sessionId
                            ? { ...session, status: 'completed' as const }
                            : session
                    )
                }));
            },

            getUpcomingSessions: (groupId) => {
                return get().sessions.filter(
                    s => s.groupId === groupId && s.status === 'scheduled'
                );
            },

            requestPeerTeaching: (teachingData) => {
                const id = `teaching_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
                const newTeaching: PeerTeaching = {
                    ...teachingData,
                    id,
                    status: 'requested',
                    createdAt: new Date()
                };

                set(state => ({
                    peerTeachings: [...state.peerTeachings, newTeaching]
                }));

                return id;
            },

            acceptPeerTeaching: (teachingId) => {
                set(state => ({
                    peerTeachings: state.peerTeachings.map(teaching =>
                        teaching.id === teachingId
                            ? { ...teaching, status: 'accepted' as const }
                            : teaching
                    )
                }));
            },

            completePeerTeaching: (teachingId, rating, feedback) => {
                set(state => ({
                    peerTeachings: state.peerTeachings.map(teaching =>
                        teaching.id === teachingId
                            ? {
                                ...teaching,
                                status: 'completed' as const,
                                rating,
                                feedback,
                                completedAt: new Date()
                            }
                            : teaching
                    )
                }));
            },

            getMyTeachingRequests: (userId) => {
                return get().peerTeachings.filter(
                    t => t.teacherId === userId || t.studentId === userId
                );
            },

            createCollaborativeNote: (noteData) => {
                const id = `note_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
                const newNote: CollaborativeNote = {
                    ...noteData,
                    id,
                    version: 1,
                    lastModified: new Date(),
                    contributors: []
                };

                set(state => ({
                    collaborativeNotes: [...state.collaborativeNotes, newNote]
                }));

                get().addActivity({
                    groupId: noteData.groupId,
                    type: 'note_shared',
                    description: `New collaborative note: ${noteData.topic}`,
                    userId: 'system'
                });

                return id;
            },

            updateCollaborativeNote: (noteId, userId, content) => {
                set(state => ({
                    collaborativeNotes: state.collaborativeNotes.map(note =>
                        note.id === noteId
                            ? {
                                ...note,
                                content,
                                version: note.version + 1,
                                lastModified: new Date(),
                                contributors: [
                                    ...note.contributors,
                                    {
                                        userId,
                                        contribution: 'Updated content',
                                        timestamp: new Date()
                                    }
                                ]
                            }
                            : note
                    )
                }));
            },

            getGroupNotes: (groupId) => {
                return get().collaborativeNotes.filter(n => n.groupId === groupId);
            },

            addActivity: (activityData) => {
                const id = `activity_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
                const newActivity: GroupActivity = {
                    ...activityData,
                    id,
                    timestamp: new Date()
                };

                set(state => ({
                    activities: [...state.activities, newActivity].slice(-100) // Keep last 100
                }));
            },

            getGroupActivities: (groupId, limit = 20) => {
                return get()
                    .activities.filter(a => a.groupId === groupId)
                    .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
                    .slice(0, limit);
            }
        }),
        {
            name: 'collaborative-storage',
            version: 1
        }
    )
);
