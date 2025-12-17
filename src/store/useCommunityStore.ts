import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Group, ProjectIdea, Reel, GroupMessage } from '@/types';
import { v4 as uuidv4 } from 'uuid';

interface CommunityState {
    groups: Group[];
    projects: ProjectIdea[];
    reels: Reel[];

    // UI State
    isLoading: boolean;
    error: string | null;
    setError: (error: string | null) => void;


    // Actions
    joinGroup: (groupId: string) => void;
    addProject: (project: Omit<ProjectIdea, 'id' | 'likes' | 'hasLiked' | 'timestamp'>) => void;
    toggleProjectLike: (projectId: string) => void;
    joinProject: (projectId: string) => void;
    addReel: (reel: Omit<Reel, 'id' | 'likes' | 'views'>) => void;
    addGroup: (group: Omit<Group, 'id' | 'members' | 'isJoined' | 'projects'>) => void;
    requestToJoinGroup: (groupId: string) => void;
    approveJoinRequest: (groupId: string) => void;

    // Chat Actions
    activeGroupId: string | null;
    setActiveGroup: (groupId: string | null) => void;

    // Sub-navigation
    activeGroupTab: string;
    setActiveGroupTab: (tab: string) => void;

    // Live Board State
    isLiveStudioOpen: boolean;
    setLiveStudioOpen: (isOpen: boolean) => void;

    groupMessages: Record<string, GroupMessage[]>;
    sendGroupMessage: (groupId: string, message: Omit<GroupMessage, 'id' | 'timestamp' | 'userId' | 'userName' | 'groupId'>) => void;
}

const MOCK_GROUPS: Group[] = [
    {
        id: 'g1',
        name: 'React Builders Club',
        description: 'A community for React developers building real-world projects together.',
        topic: 'React',
        members: 1240,
        isJoined: false,
        projects: 45
    },
    {
        id: 'g2',
        name: 'Python AI Lab',
        description: 'Experiments with LLMs, RAG pipelines, and Data Science.',
        topic: 'Python',
        members: 890,
        isJoined: true,
        projects: 32
    },
    {
        id: 'g3',
        name: 'System Design Peers',
        description: 'Mock interviews and architectural deep dives.',
        topic: 'System Design',
        members: 2100,
        isJoined: false,
        projects: 12
    }
];

const MOCK_PROJECTS: ProjectIdea[] = [
    {
        id: 'p1',
        title: 'AI Travel Planner',
        description: 'Building a travel itinerary generator using Gemini API and React. Need someone to help with the map integration.',
        authorName: 'Sarah Jenkins',
        tags: ['React', 'AI', 'Maps'],
        lookingFor: ['Frontend Dev', 'UX Designer'],
        spotsLeft: 2,
        likes: 24,
        hasLiked: false,
        timestamp: Date.now() - 3600000,
        groupId: 'g1' // Linked to React Builders
    },
    {
        id: 'p2',
        title: 'Open Source UI Library',
        description: 'Creating a accessible component library based on Radix UI. Looking for contributors!',
        authorName: 'David Code',
        tags: ['TypeScript', 'Design System'],
        lookingFor: ['Contributors'],
        spotsLeft: 5,
        likes: 156,
        hasLiked: true,
        timestamp: Date.now() - 86400000,
        groupId: 'g1' // Linked to React Builders
    }
];

const MOCK_REELS: Reel[] = []; // Start empty to enforce "user uploads only"

export const useCommunityStore = create<CommunityState>()(
    persist(
        (set) => ({
            groups: MOCK_GROUPS,
            projects: MOCK_PROJECTS,
            reels: MOCK_REELS,
            activeGroupId: null,
            // Live Studio
            isLiveStudioOpen: false,
            setLiveStudioOpen: (isOpen) => set({ isLiveStudioOpen: isOpen }),

            // Group Messages Logic
            groupMessages: {},

            // UI State Initial Values
            isLoading: false,
            error: null,
            setError: (error) => set({ error }),

            // Actions
            setActiveGroup: (id) => set({ activeGroupId: id }),

            activeGroupTab: 'chat',
            setActiveGroupTab: (tab) => set({ activeGroupTab: tab }),

            joinGroup: (groupId) => {
                set({ isLoading: true, error: null });
                try {
                    set((state) => {
                        const groupExists = state.groups.find(g => g.id === groupId);
                        if (!groupExists) throw new Error("Group not found");

                        return {
                            groups: state.groups.map(g =>
                                g.id === groupId ? { ...g, isJoined: true, members: g.members + 1 } : g
                            ),
                            isLoading: false
                        };
                    });
                } catch (error: any) {
                    set({ error: error.message, isLoading: false });
                }
            },

            requestToJoinGroup: (groupId) => {
                set({ isLoading: true, error: null });
                try {
                    set((state) => {
                        const groupExists = state.groups.find(g => g.id === groupId);
                        if (!groupExists) throw new Error("Group not found");

                        return {
                            groups: state.groups.map(g =>
                                g.id === groupId ? { ...g, hasRequested: true } : g
                            ),
                            isLoading: false
                        };
                    });
                } catch (error: any) {
                    set({ error: error.message, isLoading: false });
                }
            },


            // Mock admin action to approve self (for demo)
            approveJoinRequest: (groupId) => set((state) => ({
                groups: state.groups.map(g =>
                    g.id === groupId ? { ...g, hasRequested: false, isJoined: true, members: g.members + 1 } : g
                )
            })),

            addProject: (projectData) => {
                set({ isLoading: true, error: null });
                try {
                    if (!projectData.title || !projectData.description) {
                        throw new Error("Project title and description are required");
                    }
                    set((state) => ({
                        projects: [
                            {
                                id: uuidv4(),
                                ...projectData,
                                likes: 0,
                                hasLiked: false,
                                timestamp: new Date().getTime()
                            },
                            ...state.projects
                        ],
                        isLoading: false
                    }));
                } catch (error: any) {
                    set({ error: error.message, isLoading: false });
                }
            },

            addReel: (reelData) => {
                set({ isLoading: true, error: null });
                try {
                    set((state) => ({
                        reels: [
                            {
                                id: uuidv4(),
                                ...reelData,
                                likes: 0,
                                views: "0",
                            },
                            ...state.reels
                        ],
                        isLoading: false
                    }));
                } catch (error: any) {
                    set({ error: error.message, isLoading: false });
                }
            },


            toggleProjectLike: (projectId) => set((state) => ({
                projects: state.projects.map(p =>
                    p.id === projectId ? { ...p, hasLiked: !p.hasLiked, likes: p.hasLiked ? p.likes - 1 : p.likes + 1 } : p
                )
            })),

            joinProject: (projectId) => set((state) => ({
                projects: state.projects.map(p =>
                    p.id === projectId ? { ...p, spotsLeft: Math.max(0, p.spotsLeft - 1) } : p
                )
            })),

            addGroup: (groupData) => {
                set({ isLoading: true, error: null });
                try {
                    if (!groupData.name) throw new Error("Group name is required");
                    set((state) => ({
                        groups: [
                            {
                                id: uuidv4(),
                                ...groupData,
                                members: 1, // Creator is first member
                                isJoined: true, // Creator auto-joins
                                projects: 0,
                                hasRequested: false,
                                repoName: `${groupData.name.toLowerCase().replace(/\s+/g, '-')}/repo`,
                                files: [{ name: "README.md", type: "file", size: "1kb", language: "markdown", content: `# ${groupData.name}\n\n${groupData.description}`, updatedAt: new Date() }]
                            },
                            ...state.groups
                        ],
                        isLoading: false
                    }));
                } catch (error: any) {
                    set({ error: error.message, isLoading: false });
                }
            },


            sendGroupMessage: (groupId, messageData) => {
                set({ isLoading: true, error: null });
                try {
                    if (!messageData.content) throw new Error("Message content cannot be empty");
                    set((state) => {
                        const newMessage: GroupMessage = {
                            id: uuidv4(),
                            groupId,
                            userId: 'current-user', // Mock ID
                            userName: 'You', // Mock Name
                            timestamp: Date.now(),
                            ...messageData
                        };

                        return {
                            groupMessages: {
                                ...state.groupMessages,
                                [groupId]: [...(state.groupMessages[groupId] || []), newMessage]
                            },
                            isLoading: false
                        };
                    });
                } catch (error: any) {
                    set({ error: error.message, isLoading: false });
                }
            }

        }),
        {
            name: 'community-storage',
            version: 1 // Force update to load new mock data structure
        }
    )
);
