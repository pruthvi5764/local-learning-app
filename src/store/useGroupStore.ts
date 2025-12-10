
import { create } from 'zustand';
import {
    collection,
    addDoc,
    doc,
    getDoc,
    updateDoc,
    arrayUnion,
    onSnapshot,
    query,
    orderBy,
    serverTimestamp
} from 'firebase/firestore';
import { db, auth } from '@/lib/firebase';

export interface GroupMessage {
    id: string;
    text: string;
    senderId: string;
    senderName: string;
    timestamp: any; // Firestore Timestamp
}

export interface StudyGroup {
    id: string;
    name: string;
    members: string[]; // User IDs
    createdAt: any;
    voiceUrl?: string; // Optional Jitsi/Meet link
    sharedNotes?: string;
}

interface GroupState {
    currentGroup: StudyGroup | null;
    messages: GroupMessage[];
    isLoading: boolean;
    error: string | null;

    createGroup: (name: string) => Promise<string>;
    joinGroup: (groupId: string) => Promise<void>;
    leaveGroup: () => void;
    sendMessage: (text: string) => Promise<void>;
    updateSharedNotes: (notes: string) => Promise<void>;
    setVoiceUrl: (url: string) => Promise<void>;
    unsubscribers: (() => void)[];
}

export const useGroupStore = create<GroupState>((set, get) => ({
    currentGroup: null,
    messages: [],
    isLoading: false,
    error: null,
    unsubscribers: [] as Array<() => void>,

    createGroup: async (name: string) => {
        set({ isLoading: true, error: null });
        try {
            const user = auth.currentUser;
            if (!user) throw new Error("Must be logged in");

            const groupRef = await addDoc(collection(db, "groups"), {
                name,
                members: [user.uid],
                createdAt: serverTimestamp(),
                sharedNotes: "# Shared Notes\n\nStart collaborating here!"
            });

            // Auto-join
            await get().joinGroup(groupRef.id);
            return groupRef.id;
        } catch (error: any) {
            set({ error: error.message, isLoading: false });
            throw error;
        }
    },

    joinGroup: async (groupId: string) => {
        // Cleanup previous subscriptions if switching groups directly
        get().leaveGroup();

        set({ isLoading: true, error: null });
        try {
            const user = auth.currentUser;
            if (!user) throw new Error("Must be logged in");

            const groupRef = doc(db, "groups", groupId);
            const groupSnap = await getDoc(groupRef);

            if (!groupSnap.exists()) {
                throw new Error("Group not found");
            }

            // Add user to members if not already there
            await updateDoc(groupRef, {
                members: arrayUnion(user.uid)
            });

            const groupData = { id: groupSnap.id, ...groupSnap.data() } as StudyGroup;
            set({ currentGroup: groupData, isLoading: false });

            // Set up Real-time Listeners
            const unsubGroup = onSnapshot(groupRef, (doc) => {
                set({ currentGroup: { id: doc.id, ...doc.data() } as StudyGroup });
            });

            const messagesQuery = query(
                collection(db, "groups", groupId, "messages"),
                orderBy("timestamp", "asc")
            );

            const unsubMessages = onSnapshot(messagesQuery, (snapshot) => {
                const msgs = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as GroupMessage));
                set({ messages: msgs });
            });

            set({ unsubscribers: [unsubGroup, unsubMessages] });

        } catch (error: any) {
            set({ error: error.message, isLoading: false });
            throw error;
        }
    },

    leaveGroup: () => {
        const { unsubscribers } = get();
        unsubscribers.forEach(unsub => unsub());
        set({ currentGroup: null, messages: [], unsubscribers: [] });
    },

    sendMessage: async (text: string) => {
        const { currentGroup } = get();
        const user = auth.currentUser;
        if (!currentGroup || !user) return;

        await addDoc(collection(db, "groups", currentGroup.id, "messages"), {
            text,
            senderId: user.uid,
            senderName: user.displayName || "Anonymous",
            timestamp: serverTimestamp()
        });
    },

    updateSharedNotes: async (notes: string) => {
        const { currentGroup } = get();
        if (!currentGroup) return;

        // Optimistic update
        set(state => ({
            currentGroup: state.currentGroup ? { ...state.currentGroup, sharedNotes: notes } : null
        }));

        const groupRef = doc(db, "groups", currentGroup.id);
        await updateDoc(groupRef, { sharedNotes: notes });
    },

    setVoiceUrl: async (url: string) => {
        const { currentGroup } = get();
        if (!currentGroup) return;

        const groupRef = doc(db, "groups", currentGroup.id);
        await updateDoc(groupRef, { voiceUrl: url });
    }
}));
