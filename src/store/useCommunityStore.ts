import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Group, ProjectIdea, Reel, GroupMessage, GroupTask, ProjectFile, Squad } from '@/types';
import { v4 as uuidv4 } from 'uuid';
import { searchVideos, searchShorts } from '@/lib/youtube-ai-service';

interface CommunityState {
    groups: Group[];
    projects: ProjectIdea[];
    reels: Reel[];
    seenVideoIds: string[];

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

    // Reels Actions
    fetchReels: (query: string, append?: boolean) => Promise<void>;
    markReelSeen: (reelId: string) => void;

    // Task & Repo Actions (Added to fix build)
    addTask: (groupId: string, task: GroupTask) => void;
    updateTaskStatus: (groupId: string, taskId: string, status: string) => void;
    addRepoFile: (groupId: string, file: ProjectFile) => void;
}

const MOCK_SQUADS: Squad[] = [
    {
        id: 'g1',
        name: 'React Builders Club',
        type: 'study',
        description: 'A community for React developers building real-world projects together.',
        topic: 'React',
        members: 1240,
        isJoined: false,
        timestamp: Date.now() - 86400000 * 5,
        projects: 45 // keeping for compat if components use it, though unified Squad covers it
    } as any,
    {
        id: 'g2',
        name: 'Python AI Lab',
        type: 'study',
        description: 'Experiments with LLMs, RAG pipelines, and Data Science.',
        topic: 'Python',
        members: 890,
        isJoined: true,
        timestamp: Date.now() - 86400000 * 2,
    } as any,
    {
        id: 'p1',
        name: 'AI Travel Planner',
        type: 'project',
        description: 'Building a travel itinerary generator using Gemini API and React. Need someone to help with the map integration.',
        authorName: 'Sarah Jenkins',
        tags: ['React', 'AI', 'Maps'],
        lookingFor: ['Frontend Dev', 'UX Designer'],
        spotsLeft: 2,
        likes: 24,
        hasLiked: false,
        timestamp: Date.now() - 3600000,
        topic: 'React',
        members: 5,
        isJoined: false
    }
];

const MOCK_REELS: Reel[] = []; // Start empty to enforce "user uploads only"

export const useCommunityStore = create<CommunityState>()(
    persist(
        (set, get) => ({
            groups: MOCK_SQUADS.filter(s => s.type === 'study'),
            projects: MOCK_SQUADS.filter(s => s.type === 'project'),
            reels: MOCK_REELS,
            seenVideoIds: [],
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
                    if (!projectData.name || !projectData.description) {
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

            markReelSeen: (reelId) => {
                set((state: any) => {
                    if (state.seenVideoIds.includes(reelId)) return state;
                    return { seenVideoIds: [...state.seenVideoIds, reelId] };
                });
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
            },

            fetchReels: async (query, append = false) => {
                const { reels, seenVideoIds } = get();
                set({ isLoading: true });
                try {
                    // Use searchShorts for better vertical content
                    const searchResult = await searchShorts(query, 20); // Fetch more to allow for filtering
                    if (searchResult && searchResult.videos) {
                        // Filter out duplicates AND already seen videos
                        const filteredVideos = searchResult.videos.filter(v =>
                            !seenVideoIds.includes(v.id) &&
                            (append ? !reels.some(r => r.id === v.id) : true)
                        );

                        const newReels: Reel[] = filteredVideos.map(v => ({
                            id: v.id,
                            title: v.title,
                            videoUrl: `https://www.youtube.com/shorts/${v.id}`,
                            thumbnailUrl: v.thumbnailUrl,
                            authorName: v.channelTitle,
                            likes: Math.floor(Math.random() * 500) + 100,
                            views: (v.viewCount || 1200).toString(),
                            timestamp: Date.now(),
                            tags: [],
                            category: 'General',
                            description: v.description
                        }));

                        set({
                            reels: append ? [...reels, ...newReels] : newReels,
                            isLoading: false
                        });
                    } else {
                        set({ isLoading: false });
                    }
                } catch (err) {
                    console.error("Failed to fetch reels", err);
                    set({ isLoading: false });
                }
            },

            // --- ADDED ACTIONS ---
            addTask: (groupId, task) => {
                set((state) => ({
                    groups: state.groups.map(g =>
                        g.id === groupId ? { ...g, tasks: [...(g.tasks || []), task] } : g
                    )
                }));
            },

            updateTaskStatus: (groupId, taskId, status) => {
                set((state) => ({
                    groups: state.groups.map(g => {
                        if (g.id !== groupId || !g.tasks) return g;
                        return {
                            ...g,
                            tasks: g.tasks.map(t =>
                                t.id === taskId ? { ...t, status } : t
                            )
                        };
                    })
                }));
            },

            addRepoFile: (groupId, file) => {
                set((state) => ({
                    groups: state.groups.map(g =>
                        g.id === groupId ? { ...g, files: [...(g.files || []), file] } : g
                    )
                }));
            }
        }),
        {
            name: 'community-storage',
            version: 1 // Force update to load new mock data structure
        }
    )
);

