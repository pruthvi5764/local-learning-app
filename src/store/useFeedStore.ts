import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Post, PostType } from '@/types';
import { v4 as uuidv4 } from 'uuid';

interface FeedState {
    posts: Post[];
    addPost: (content: string, type: PostType, userId: string, userName: string, imageUrl?: string, topicTag?: string) => void;
    toggleLike: (postId: string, userId: string) => void;
    addComment: (postId: string, userId: string, userName: string, content: string) => void;
    fetchTrendingPosts: () => Promise<void>;
}

const MOCK_POSTS: Post[] = [
    {
        id: 'ai_1',
        userId: 'ai_tutor',
        userName: 'AI Mentor 🤖',
        userAvatar: '',
        content: '🎓 **Daily Tip**: Consistency > Intensity. \n\nLearning 30 minutes every day is far more effective than cramming for 5 hours once a week. What is your learning streak? 🔥 #StudyTips #GrowthMindset',
        type: 'resource',
        likes: 156,
        hasLiked: false,
        comments: [],
        timestamp: Date.now() - 1200000,
        topicTag: 'Productivity'
    },
    {
        id: 'ai_2',
        userId: 'ai_tutor',
        userName: 'AI Mentor 🤖',
        userAvatar: '',
        content: 'Did you know? standard `map` and `filter` in JavaScript create new arrays. If you are processing huge datasets, consider chaining them carefully or using `reduce` to do it in one pass! 💡 #JavaScript #Performance',
        type: 'learning_milestone',
        likes: 89,
        hasLiked: false,
        comments: [],
        timestamp: Date.now() - 3600000 * 5,
        topicTag: 'JavaScript'
    },
    {
        id: '1',
        userId: 'user_1',
        userName: 'Alex Chen',
        userAvatar: '',
        content: 'Just finished the Advanced React Patterns module! The compound component pattern is a game changer. 🚀 #React #Coding',
        type: 'learning_milestone',
        likes: 12,
        hasLiked: false,
        comments: [
            { id: 'c1', userId: 'user_2', userName: 'Sarah J.', content: 'Congrats! That is a tough one.', timestamp: Date.now() - 100000 }
        ],
        timestamp: Date.now() - 3600000,
        topicTag: 'React JS'
    },
    {
        id: '2',
        userId: 'user_3',
        userName: 'Mike Ross',
        content: 'Anyone have good resources for understanding Kubernetes services? I am a bit stuck on Ingress. 🤔',
        type: 'question',
        likes: 5,
        hasLiked: false,
        comments: [],
        timestamp: Date.now() - 7200000,
        topicTag: 'DevOps'
    },
    {
        id: '3',
        userId: 'user_1',
        userName: 'Pruthviraj Sajjan',
        content: 'Started learning Python for Data Science today. The ecosystem is huge!',
        type: 'update',
        likes: 24,
        hasLiked: true,
        comments: [],
        timestamp: Date.now() - 86400000,
        topicTag: 'Python'
    }
];

export const useFeedStore = create<FeedState>()(
    persist(
        (set) => ({
            posts: MOCK_POSTS,

            addPost: (content, type, userId, userName, imageUrl, topicTag) => {
                const newPost: Post = {
                    id: uuidv4(),
                    userId,
                    userName,
                    content,
                    type,
                    likes: 0,
                    hasLiked: false,
                    comments: [],
                    timestamp: Date.now(),
                    imageUrl,
                    topicTag
                };
                set((state) => ({
                    posts: [newPost, ...state.posts]
                }));
            },

            toggleLike: (postId) => { // Removed unused userId
                set((state) => ({
                    posts: state.posts.map(post => {
                        if (post.id === postId) {
                            return {
                                ...post,
                                likes: post.hasLiked ? post.likes - 1 : post.likes + 1,
                                hasLiked: !post.hasLiked
                            };
                        }
                        return post;
                    })
                }));
            },

            addComment: (postId, userId, userName, content) => {
                const newComment = {
                    id: uuidv4(),
                    userId,
                    userName,
                    content,
                    timestamp: Date.now()
                };
                set((state) => ({
                    posts: state.posts.map(post => {
                        if (post.id === postId) {
                            return {
                                ...post,
                                comments: [...post.comments, newComment]
                            };
                        }
                        return post;
                    })
                }));
            },

            fetchTrendingPosts: async () => {
                try {
                    const response = await fetch('https://dev.to/api/articles?tag=webdev&top=5');
                    const articles = await response.json();

                    if (!Array.isArray(articles)) return;

                    const newPosts: Post[] = articles.map((article: any) => ({
                        id: article.id.toString(),
                        userId: 'devto_' + article.user.username,
                        userName: article.user.name,
                        userAvatar: article.user.profile_image,
                        content: `***Featured Article***: **${article.title}**\n\n${article.description}\n\n[Read full article on Dev.to](${article.url})`,
                        type: 'resource',
                        likes: article.public_reactions_count,
                        hasLiked: false,
                        comments: [],
                        timestamp: new Date(article.published_at).getTime(),
                        topicTag: article.tag_list[0] || 'WebDev'
                    }));

                    set((state) => {
                        // Filter out existing Dev.to posts to avoid duplicates if re-fetched
                        const existingIds = new Set(state.posts.map(p => p.id));
                        const uniqueNewPosts = newPosts.filter(p => !existingIds.has(p.id));
                        return {
                            posts: [...uniqueNewPosts, ...state.posts]
                        };
                    });
                } catch (error) {
                    console.error("Failed to fetch trending posts", error);
                }
            }
        }),
        {
            name: 'feed-storage',
        }
    )
);
