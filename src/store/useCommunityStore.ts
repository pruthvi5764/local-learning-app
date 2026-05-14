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
    reelsQuery: string;
    reelsNextPageToken: string | null;
    reelsHasMore: boolean;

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
const COMMUNITY_STORE_VERSION = 2;

type PersistedCommunitySlice = Pick<
    CommunityState,
    | 'groups'
    | 'projects'
    | 'reels'
    | 'seenVideoIds'
    | 'reelsQuery'
    | 'reelsNextPageToken'
    | 'reelsHasMore'
    | 'activeGroupId'
    | 'activeGroupTab'
    | 'isLiveStudioOpen'
    | 'groupMessages'
>;

function createPersistDefaults(): PersistedCommunitySlice {
    return {
        groups: MOCK_SQUADS.filter(s => s.type === 'study'),
        projects: MOCK_SQUADS.filter(s => s.type === 'project'),
        reels: MOCK_REELS,
        seenVideoIds: [],
        reelsQuery: 'coding tips',
        reelsNextPageToken: null,
        reelsHasMore: true,
        activeGroupId: null,
        activeGroupTab: 'chat',
        isLiveStudioOpen: false,
        groupMessages: {},
    };
}

function sanitizePersistedCommunityState(value: unknown): PersistedCommunitySlice {
    const defaults = createPersistDefaults();
    if (!value || typeof value !== 'object') {
        return defaults;
    }

    const state = value as Partial<CommunityState>;
    const seenVideoIds = Array.isArray(state.seenVideoIds)
        ? state.seenVideoIds.filter((id): id is string => typeof id === 'string')
        : defaults.seenVideoIds;

    return {
        groups: Array.isArray(state.groups) ? state.groups : defaults.groups,
        projects: Array.isArray(state.projects) ? state.projects : defaults.projects,
        reels: Array.isArray(state.reels) ? state.reels : defaults.reels,
        seenVideoIds,
        reelsQuery: typeof state.reelsQuery === 'string' ? state.reelsQuery : defaults.reelsQuery,
        reelsNextPageToken:
            typeof state.reelsNextPageToken === 'string' ? state.reelsNextPageToken : defaults.reelsNextPageToken,
        reelsHasMore: typeof state.reelsHasMore === 'boolean' ? state.reelsHasMore : defaults.reelsHasMore,
        activeGroupId: typeof state.activeGroupId === 'string' ? state.activeGroupId : null,
        activeGroupTab: typeof state.activeGroupTab === 'string' ? state.activeGroupTab : defaults.activeGroupTab,
        isLiveStudioOpen:
            typeof state.isLiveStudioOpen === 'boolean' ? state.isLiveStudioOpen : defaults.isLiveStudioOpen,
        groupMessages:
            state.groupMessages && typeof state.groupMessages === 'object'
                ? (state.groupMessages as Record<string, GroupMessage[]>)
                : defaults.groupMessages,
    };
}

export const useCommunityStore = create<CommunityState>()(
    persist(
        (set, get) => ({
            ...createPersistDefaults(),
            // Live Studio
            setLiveStudioOpen: (isOpen) => set({ isLiveStudioOpen: isOpen }),

            // Group Messages Logic
            // UI State Initial Values
            isLoading: false,
            error: null,
            setError: (error) => set({ error }),

            // Actions
            setActiveGroup: (id) => set({ activeGroupId: id }),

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
                const { reels, seenVideoIds, reelsNextPageToken, reelsHasMore } = get();
                if (append && (!reelsHasMore || !reelsNextPageToken)) {
                    return;
                }

                set({ isLoading: true });
                try {
                    const nextToken = append ? reelsNextPageToken || undefined : undefined;
                    // Use searchShorts for better vertical content
                    const searchResult = await searchShorts(query, 20, nextToken); // Fetch more to allow for filtering
                    if (searchResult && searchResult.videos) {
                        const existingIds = new Set(reels.map(r => r.id));
                        // Filter out duplicates AND already seen videos
                        const filteredVideos = searchResult.videos.filter(v =>
                            (append ? !seenVideoIds.includes(v.id) : true) &&
                            (append ? !existingIds.has(v.id) : true)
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

                        const hasMore = Boolean(searchResult.nextPageToken);
                        set({
                            reels: append ? [...reels, ...newReels] : newReels,
                            reelsQuery: query,
                            reelsNextPageToken: searchResult.nextPageToken || null,
                            reelsHasMore: hasMore,
                            isLoading: false
                        });
                    } else {
                        set({
                            reelsQuery: query,
                            reelsNextPageToken: null,
                            reelsHasMore: false,
                            isLoading: false
                        });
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
            version: COMMUNITY_STORE_VERSION,
            migrate: (persistedState, _version) => sanitizePersistedCommunityState(persistedState),
            partialize: (state): PersistedCommunitySlice => ({
                groups: state.groups,
                projects: state.projects,
                reels: state.reels,
                seenVideoIds: state.seenVideoIds,
                reelsQuery: state.reelsQuery,
                reelsNextPageToken: state.reelsNextPageToken,
                reelsHasMore: state.reelsHasMore,
                activeGroupId: state.activeGroupId,
                activeGroupTab: state.activeGroupTab,
                isLiveStudioOpen: state.isLiveStudioOpen,
                groupMessages: state.groupMessages,
            }),
        }
    )
);

