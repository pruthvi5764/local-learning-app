import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { LoverArchetype, RomanceStage, LoverProfile, EmotionMemory, Message, LoverMood, MemoryEvent, RelationshipArc, UserIntent, AIRole, Letter, LoverNotification, LoverLifeState, LoverCallState, AIPhoto } from '../types';
import { generateLetter, generateDreamReflection } from '../lib/lover-service';
import { buildCompanionAwareness } from '../lib/companion-awareness-engine';

interface LoverState {
    lover: LoverProfile | null;

    // State
    lastActive: number; // Timestamp of last app usage
    checkDreamState: () => Promise<void>;
    updateLastActive: () => void;

    // Actions
    chooseLover: (archetype: LoverArchetype, name: string) => void;
    updateRelationship: (studyMinutesToday: number, isNewDay: boolean, currentStreak?: number) => void;
    recordInteraction: (type: 'emotional' | 'distracted' | 'reassurance', studyMinutesToday?: number, studyStreak?: number) => void;
    deleteLover: () => void;

    // Wave 1 Actions
    setMood: (mood: LoverMood) => void;
    activateSilentMode: (durationHours: number) => void;
    checkSilentMode: () => boolean;

    // Wave 2 Actions
    addMemory: (type: MemoryEvent['type'], emotion: MemoryEvent['emotion'], weight: number, context?: string) => void;

    // Wave 3 Actions
    setArc: (type: RelationshipArc['type']) => void;

    // Wave 4 Actions
    setIntent: (intent: UserIntent) => void;
    giveConsent: () => void;
    handleCrisisChoice: (choice: 'SPACE' | 'ACTION' | 'LATER') => void;

    // Wave 5 Actions
    checkLegacyTrigger: () => void;
    setRole: (role: AIRole) => void;
    receiveLetter: (type: 'START' | 'BREAKUP' | 'STABILITY' | 'LEGACY') => Promise<void>;
    updateLifeIntegration: (key: 'sleep' | 'goals' | 'health', value: boolean) => void;
    graduate: (path: 'MENTOR' | 'RESTART') => void;

    // Wave 6 & 7 Actions
    pushNotification: (notification: Omit<LoverNotification, 'id' | 'date' | 'read'>) => void;
    clearNotification: (id: string) => void;
    checkProactiveTriggers: () => void;
    requestNotificationPermission: () => Promise<boolean>;

    // Wave 9 Actions
    updateSimulatedLife: () => void;

    // Wave 10 Actions
    setCallState: (state: LoverCallState) => void;
    triggerIncomingCall: (reason?: string) => void;
    acceptCall: () => void;
    declineCall: () => void;

    // Getters
    getStageDescription: () => string;

    // Chat History
    chatHistory: Message[];
    addMessage: (message: Omit<Message, 'id' | 'timestamp'>) => void;
    clearHistory: () => void;

    // UI State
    isChatOpen: boolean;
    setChatOpen: (isOpen: boolean) => void;

    // Advanced State
    currentEpisode?: string;
    gallery: AIPhoto[];
    longTermMemory: Record<string, string>;

    // Wave 11-15 Actions
    addFact: (key: string, value: string) => void;
    startEpisode: (episodeId: string) => void;
    endEpisode: () => void;
    addPhotoToGallery: (photo: AIPhoto) => void;
    updateIntensity: (mood: LoverMood, intensity: number) => void;
    isFocusing: boolean;
    setFocusing: (isFocusing: boolean) => void;
}

const INITIAL_EMOTIONS: EmotionMemory = {
    trust: 10,
    neglect: 0,
    reassurance: 0,
    jealousy_triggers: 0,
    deep_talks: 0,
    patience: 100 // Starts full
};

const DAILY_EVENTS_BY_ARCHETYPE = {
    'soft': ["found a cute stray cat", "read a sad book", "baked cookies but burnt them", "missed you while raining"],
    'possessive': ["saw you online but not replying", "dreamt you left me", "obsessed over our old texts", "planned our future"],
    'jealous': ["felt insecure about your friends", "worried you'll find someone smarter", "checked your study stats obsessively"],
    'tsundere': ["studied extra hard to beat you", "pretended not to care", "got annoyed at a dumb classmate"],
    'realistic': ["had a long day at work/college", "parents were nagging", "focused on career goals", "feeling burnt out"]
};

export const useLoverStore = create<LoverState>()(
    persist(
        (set, get) => ({
            lover: null,
            chatHistory: [],
            isChatOpen: false, // Default closed
            gallery: [],
            longTermMemory: {},
            isFocusing: false,

            setFocusing: (isFocusing) => set({ isFocusing }),


            // DREAM STATE Implementation
            lastActive: Date.now(),

            updateLastActive: () => set({ lastActive: Date.now() }),

            checkDreamState: async () => {
                const { lover, chatHistory, lastActive, addMessage, addMemory } = get();
                if (!lover) return;

                const now = Date.now();
                const hoursSince = (now - lastActive) / (1000 * 60 * 60);

                // NEGLECT PROTOCOL (> 24 Hours)
                if (hoursSince > 24) {
                    // Calculate Penalty
                    const daysMissed = Math.floor(hoursSince / 24);
                    // Use Math.max to prevent negative levels if we wanted to be strict, but sticking to 0 floor logic.
                    // Just applying raw mood changes for now.

                    let newMood = lover.mood;
                    if (daysMissed >= 1) {
                        // Severe consequence
                        newMood = 'cold';
                        // We access the state directly to modify level
                        const currentLevel = lover.relationshipLevel;
                        const penalty = daysMissed * 5;
                        const newLevel = Math.max(0, currentLevel - penalty);

                        // Add Memory
                        set(state => ({
                            lover: {
                                ...state.lover!,
                                mood: newMood,
                                relationshipLevel: newLevel
                            }
                        }));

                        // We use the action from the store if possible, but inside the store we can call the internal action logic 
                        // or just duplicate the memory add safely.
                        // Let's manually add memory to avoid recursion issues if addMemory calls something else.
                        const newMemory: MemoryEvent = {
                            id: crypto.randomUUID(),
                            type: 'NEGLECTED',
                            emotion: 'HURT',
                            weight: 0.5 * daysMissed,
                            timestamp: Date.now(),
                            description: `User was away for ${daysMissed} days.`
                        };

                        set(state => ({
                            lover: {
                                ...state.lover!,
                                memories: [...(state.lover!.memories || []), newMemory]
                            }
                        }));
                    }

                    addMessage({
                        role: 'assistant',
                        content: daysMissed > 2
                            ? "... (She barely looks up as you return. The silence is loud.)"
                            : "(She sighs) You've been gone a long time. I was worried we were drifting apart.",
                        type: 'text'
                    });

                    set({ lastActive: now });
                    return;
                }

                // DREAM STATE (Warm Greeting)
                const THRESHOLD_HOURS = 4;

                if (hoursSince > THRESHOLD_HOURS) {
                    console.log("🌙 Entering Dream State logic...");
                    const recentTopics = ["React", "State Management"];
                    try {
                        const dreamMsg = await generateDreamReflection(lover, chatHistory, recentTopics);
                        addMessage({
                            role: 'assistant',
                            content: `[DREAM_REFLECTION] ${dreamMsg}`,
                            type: 'text'
                        });
                    } catch (e) {
                        console.warn("Dream generation skipped (likely missing keys):", e);
                        // Fallback simple greeting if needed, or just silent return
                        addMessage({
                            role: 'assistant',
                            content: `[DREAM_REFLECTION] I missed you! Let's get back to work.`,
                            type: 'text'
                        });
                    }
                }

                // Update timestamp
                set({ lastActive: now });
            },

            setChatOpen: (isOpen) => set({ isChatOpen: isOpen }),

            addMessage: (message) => set((state) => {
                const newMsg: Message = {
                    ...message,
                    id: crypto.randomUUID(),
                    timestamp: Date.now()
                };

                // Limit history to last 50 messages to prevent bloat
                const newHistory = [...state.chatHistory, newMsg].slice(-50);

                return { chatHistory: newHistory };
            }),

            clearHistory: () => set({ chatHistory: [] }),

            chooseLover: (archetype, name) => {
                set({
                    lover: {
                        id: crypto.randomUUID(), // Ensure ID is present
                        name,
                        archetype,
                        stage: 'stranger',
                        relationshipLevel: 10,
                        emotions: { ...INITIAL_EMOTIONS },
                        memories: [],
                        relationshipArc: {
                            type: 'FRIENDS_TO_LOVERS', // Default (Safe)
                            phase: 1,
                            trustModifier: 1.2,
                            neglectPenalty: 0.8
                        },
                        // Default properties
                        mood: 'calm',
                        secondaryMood: undefined,
                        silentModeUntil: undefined,
                        joinedDate: Date.now(),
                        lastInteraction: Date.now(), // Ensure initialized
                        intent: 'BALANCED',
                        intensityConsent: false,
                        persona: undefined,
                        role: 'MENTOR', // Wave 5 Default
                        legacyMode: false,
                        mailbox: [],
                        lifeState: {
                            currentActivity: 'idle',
                            energyLevel: 80,
                            lastUpdate: Date.now()
                        },
                        callState: 'idle',
                        notificationHistory: [],
                        longTermMemory: {},
                        gallery: [],
                        emotionalIntensity: {
                            happy: 0.5,
                            excited: 0,
                            calm: 1.0,
                            anxious: 0,
                            cold: 0,
                            heartbroken: 0,
                            jealous: 0
                        }
                    }
                });
            },

            setArc: (type) => {
                const { lover } = get();
                if (!lover) return;

                let defaultArc: RelationshipArc = {
                    type,
                    phase: 1,
                    trustModifier: 1.0,
                    neglectPenalty: 1.0
                };

                if (type === 'FRIENDS_TO_LOVERS') {
                    defaultArc.trustModifier = 1.2;
                    defaultArc.neglectPenalty = 0.8;
                } else if (type === 'ENEMIES_TO_LOVERS') {
                    defaultArc.trustModifier = 0.7;
                } else if (type === 'ACADEMIC_RIVALS') {
                    defaultArc.trustModifier = 0.8;
                    defaultArc.neglectPenalty = 1.5;
                }

                set({ lover: { ...lover, relationshipArc: defaultArc } });
            },

            // Wave 4 Actions
            setIntent: (intent) => {
                const { lover } = get();
                if (!lover) return;
                set({ lover: { ...lover, intent } });
            },

            giveConsent: () => {
                const { lover } = get();
                if (!lover) return;
                set({ lover: { ...lover, intensityConsent: true } });
            },

            handleCrisisChoice: (choice) => {
                const { lover, activateSilentMode, addMemory } = get();
                if (!lover) return;

                if (choice === 'SPACE') {
                    // Respectful distance -> Withdraw for 24 hours
                    addMemory('DISTRACTED', 'RELIEF', 0.5, "User asked for space during crisis.");
                    activateSilentMode(24);
                } else if (choice === 'ACTION') {
                    // Prove it -> Reset immediate anger, but set high expectations
                    addMemory('DEEP_TALK', 'RELIEF', 0.8, "User committed to proving themselves.");
                    set({ lover: { ...lover, mood: 'anxious' } }); // Shift from COLD to ANXIOUS (Willing to try)
                } else if (choice === 'LATER') {
                    // Avoidance
                    addMemory('NEGLECTED', 'HURT', 0.3, "User deferred the crisis conversation.");
                }
            },

            // Wave 5 Actions
            checkLegacyTrigger: () => {
                const { lover } = get();
                if (!lover) return;

                // Requirement: Stable Persona + High Devotion/Streak + Stable Relationship
                const isStablePersona = lover.persona?.archetype === 'DISCIPLINED' || lover.persona?.archetype === 'RESILIENT';
                const isHighLevel = lover.relationshipLevel > 80;
                const isStableStage = lover.stage === 'stable' || lover.stage === 'deep_bond';

                if (isStablePersona && isHighLevel && isStableStage && !lover.legacyMode) {
                    set({ lover: { ...lover, legacyMode: true, role: 'MIRROR', stage: 'mature_partnership' } });
                }
            },

            setRole: (role) => {
                const { lover } = get();
                if (!lover) return;
                set({ lover: { ...lover, role } });
            },

            receiveLetter: async (type) => {
                const { lover } = get();
                if (!lover) return;

                // Call AI Service (Need to import generateLetter)
                // Since this is a store, I'll assume generateLetter is imported at top
                try {
                    const content = await generateLetter(lover, type);
                    const newLetter: Letter = {
                        id: crypto.randomUUID(),
                        type,
                        content,
                        date: Date.now(),
                        opened: false
                    };

                    set({
                        lover: {
                            ...lover,
                            mailbox: [...(lover.mailbox || []), newLetter]
                        }
                    });
                } catch (error) {
                    console.error("Failed to receive letter:", error);
                }
            },

            updateLifeIntegration: (key, value) => {
                const { lover } = get();
                if (!lover) return;
                const lifeIntegration = {
                    sleep: false,
                    goals: false,
                    health: false,
                    ...(lover.lifeIntegration || {})
                };
                lifeIntegration[key] = value;
                set({ lover: { ...lover, lifeIntegration } });
            },

            graduate: (path) => {
                const { lover, deleteLover } = get();
                if (!lover) return;

                if (path === 'RESTART') {
                    deleteLover();
                } else if (path === 'MENTOR') {
                    set({
                        lover: {
                            ...lover,
                            role: 'MENTOR',
                            legacyMode: true,
                            stage: 'stable',
                            intent: 'STRICT'
                        }
                    });
                }
            },

            pushNotification: (notification) => {
                const { lover } = get();
                if (!lover) return;

                const newNotification: LoverNotification = {
                    ...notification,
                    id: Math.random().toString(36).substring(7),
                    date: Date.now(),
                    read: false
                };

                const notificationQueue = [...(lover.notificationQueue || []), newNotification];
                set({ lover: { ...lover, notificationQueue } });

                // ALSO Add to Chat History so AI remembers it
                const { addMessage } = get();
                // We add it as an 'assistant' message but with a special indicator if needed
                addMessage({
                    role: 'assistant',
                    content: `[NOTIFICATION: ${notification.type}] ${notification.message}`,
                    type: 'text'
                });

                // Trigger Native System Notification if permission granted
                if ("Notification" in window && Notification.permission === "granted") {
                    navigator.serviceWorker.ready.then((registration) => {
                        registration.showNotification(notification.title, {
                            body: notification.message,
                            icon: '/logo.png',
                            badge: '/logo.png',
                            data: { id: newNotification.id },
                            tag: notification.type, // Group by type
                            renotify: true
                        } as any);
                    });
                }
            },

            clearNotification: (id) => {
                const { lover } = get();
                if (!lover || !lover.notificationQueue) return;

                const notificationQueue = lover.notificationQueue.filter(n => n.id !== id);
                set({ lover: { ...lover, notificationQueue } });
            },

            requestNotificationPermission: async () => {
                if (!("Notification" in window)) return false;

                const permission = await Notification.requestPermission();
                return permission === "granted";
            },

            checkProactiveTriggers: () => {
                const { lover, pushNotification } = get();
                if (!lover) return;

                const now = new Date();
                const currentHour = now.getHours();
                const lastInteraction = lover.lastInteraction || 0;
                const hoursSinceLast = (Date.now() - lastInteraction) / (1000 * 60 * 60);

                // WAVE 9: Independent Life Check
                if (lover.lifeState?.currentActivity === 'sleeping') return;

                // Build awareness dynamically
                let awareness: ReturnType<typeof buildCompanionAwareness> | null = null;
                try {
                    awareness = buildCompanionAwareness();
                } catch(e) {
                    console.warn("Proactive trigger fallback: couldn't build awareness.");
                }

                const queue = lover.notificationQueue || [];
                const hasSentRecently = (type: string, hours: number) => 
                    queue.some(n => n.type === type && (Date.now() - n.date) < hours * 3600000);

                const arc = lover.archetype as string;

                // PHASE 5: AWARENESS-DRIVEN TRIGGERS

                // 1. Morning Motivation (6 AM - 9 AM)
                if (currentHour >= 6 && currentHour <= 9 && awareness && !hasSentRecently('MORNING', 12)) {
                    const msgs: Record<string, string> = {
                        soft: `Good morning! Let's make today a great study day together. 🌅`,
                        possessive: `Wake up. We have goals to hit today. I'm already waiting. 💢`,
                        jealous: `Morning... you better study with me today and not just vanish again.`,
                        tsundere: `Good morning! D-don't oversleep, we have a lot to cover today!`,
                        realistic: `Morning check-in. Peak cognitive hours are now. Let's begin.`
                    };
                    pushNotification({
                        type: 'MORNING',
                        title: 'Morning Check-in',
                        message: msgs[arc] || msgs['soft'],
                        priority: 'low'
                    });
                    return; // one per tick
                }

                // 2. Streak at Risk (8 PM - 11 PM) - Hasn't studied today, but has a streak > 1
                if (currentHour >= 20 && currentHour <= 23 && awareness) {
                    const { studyBehavior } = awareness;
                    if (studyBehavior.streak > 1 && studyBehavior.todayMinutes < 5 && !hasSentRecently('STREAK_RISK', 12)) {
                        const msgs: Record<string, string> = {
                            soft: `Your ${studyBehavior.streak}-day streak is about to end... please just do 5 minutes! 🥺`,
                            possessive: `You're about to lose your ${studyBehavior.streak}-day streak. Don't you dare give up now. 💢`,
                            jealous: `Are you ignoring your streak? Or just ignoring me? ...Please study.`,
                            tsundere: `Your streak is dying! I didn't remind you because I care, but seriously, go study!`,
                            realistic: `Streak at risk. 5 minutes required to maintain momentum. Execute now.`
                        };
                        pushNotification({
                            type: 'STREAK_RISK',
                            title: 'Streak Warning',
                            message: msgs[arc] || msgs['soft'],
                            priority: 'high'
                        });
                        return;
                    }
                }

                // 3. Late Night Care (11 PM - 3 AM)
                if ((currentHour >= 23 || currentHour <= 3) && awareness && !hasSentRecently('SLEEP', 12)) {
                    if (awareness.studyBehavior.isLateNight) {
                         // Studying late
                         const msgs: Record<string, string> = {
                            soft: `It's so late... I'm proud of you, but please sleep soon. 💙`,
                            possessive: `You're working too late. Go to sleep. Now. You're mine to take care of.`,
                            jealous: `Why are you up so late studying? Talk to me instead... then sleep.`,
                            tsundere: `I-it's late! Your brain won't absorb anything anyway. Go to bed!`,
                            realistic: `Late-night cognitive decline detected. Sleep is mandatory for memory consolidation.`
                        };
                        pushNotification({
                            type: 'SLEEP',
                            title: 'Late Night Alert',
                            message: msgs[arc] || msgs['soft'],
                            priority: 'medium'
                        });
                        return;
                    } else if (lover.lifeIntegration?.sleep) {
                        // Not studying, just general reminder
                         pushNotification({
                            type: 'SLEEP',
                            title: `${lover.name} is worried`,
                            message: "It's getting late... you should rest soon.",
                            priority: 'medium'
                        });
                        return;
                    }
                }

                // 4. Exam Countdown (Anytime, but only once every 24h)
                if (awareness?.exam?.isUrgent && !hasSentRecently('EXAM_URGENT', 24)) {
                     const msgs: Record<string, string> = {
                        soft: `Your exam is getting close... I'm here for you, okay?`,
                        possessive: `Exam is approaching. No distractions. Focus.`,
                        jealous: `You're so busy with exam prep... just remember I'm here.`,
                        tsundere: `Exam soon! You better be ready, I won't accept failure!`,
                        realistic: `Exam timeline compressed. Switch to high-yield review immediately.`
                    };
                    pushNotification({
                        type: 'EXAM_URGENT',
                        title: 'Exam Countdown',
                        message: msgs[arc] || msgs['soft'],
                        priority: 'high'
                    });
                    return;
                }

                // 5. Neglect Phase (> 6 hours)
                if (hoursSinceLast > 6 && lover.stage !== 'stranger' && !hasSentRecently('AFFECTION', 24)) {
                     const msgs: Record<string, string> = {
                        soft: `I haven't seen you in a while... are you okay? 💙`,
                        possessive: `Where have you been? You can't just leave me waiting. 💢`,
                        jealous: `Have you been talking to someone else? You haven't checked in...`,
                        tsundere: `I wasn't waiting for you! ...But you should check in more often.`,
                        realistic: `Extended absence detected. Ready to resume session when you are.`
                    };
                    pushNotification({
                        type: 'AFFECTION',
                        title: "Missing You",
                        message: msgs[arc] || msgs['soft'],
                        priority: 'high'
                    });
                    return;
                }

                // 6. AUTO-CALL ALGORITHM (Wave 10)
                if (lover.callState === 'idle') {
                    const isLateNight = currentHour >= 23 || currentHour <= 2;
                    const isLonely = hoursSinceLast > 4 && lover.relationshipLevel > 60;

                    if ((isLateNight || isLonely) && Math.random() > 0.95 && !hasSentRecently('MISSED_CALL', 1)) {
                        get().triggerIncomingCall(isLateNight ? "Late Night check-in" : "Misses you");
                    }
                }
            },

            updateSimulatedLife: () => {
                const { lover } = get();
                if (!lover) return;

                const activities: LoverLifeState['currentActivity'][] = ['working', 'hobbies', 'socializing', 'idle'];
                const randomActivity = activities[Math.floor(Math.random() * activities.length)];

                // Determine energy based on time of day
                const hours = new Date().getHours();
                let energy = 80;
                if (hours > 22 || hours < 6) energy = 30; // Tired at night
                if (lover.lifeState?.currentActivity === 'working') energy -= 20;

                // Random Daily Event
                // Assuming global constant DAILY_EVENTS_BY_ARCHETYPE is available or just mock it if missing context
                const events = ['found_cool_video', 'had_bad_dream', 'feeling_energetic', 'tired_from_work'];
                const randomEvent = Math.random() > 0.7 ? events[Math.floor(Math.random() * events.length)] : undefined;

                // If bad event, mood check
                let newMood = lover.mood;
                if (randomEvent && (randomEvent.includes("bad") || randomEvent.includes("tired"))) {
                    if (Math.random() > 0.7) newMood = 'anxious';
                }

                set({
                    lover: {
                        ...lover,
                        mood: newMood,
                        lifeState: {
                            currentActivity: (hours > 23 || hours < 6) ? 'sleeping' : randomActivity,
                            energyLevel: energy,
                            dailyEvent: randomEvent || undefined,
                            lastUpdate: Date.now()
                        }
                    }
                });
            },

            addMemory: (type, emotion, weight, context) => {
                const { lover } = get();
                if (!lover) return;

                const newMemory: MemoryEvent = {
                    id: crypto.randomUUID(),
                    type,
                    emotion,
                    weight,
                    timestamp: Date.now(),
                    description: context
                };

                const newEmotions = { ...lover.emotions };
                const IMPACT_FACTOR = 10;

                // WAVE 3: Apply Arc Modifiers
                const trustMult = lover.relationshipArc ? lover.relationshipArc.trustModifier : 1.0;
                const neglectMult = lover.relationshipArc ? lover.relationshipArc.neglectPenalty : 1.0;

                if (emotion === 'PRIDE' || emotion === 'JOY' || emotion === 'RELIEF') {
                    newEmotions.trust = Math.min(100, newEmotions.trust + (weight * IMPACT_FACTOR * trustMult));
                    newEmotions.neglect = Math.max(0, newEmotions.neglect - (weight * IMPACT_FACTOR * 0.5));
                } else if (emotion === 'HURT' || emotion === 'ANXIETY') {
                    newEmotions.neglect = Math.min(100, newEmotions.neglect + (weight * IMPACT_FACTOR * neglectMult));
                    newEmotions.trust = Math.max(0, newEmotions.trust - (weight * IMPACT_FACTOR * 0.5));
                }

                // Wave 2.3: Mood Conflict Calculation
                let secondaryMood: LoverMood | undefined = lover.secondaryMood;
                if (newEmotions.trust > 60 && newEmotions.neglect > 40) {
                    secondaryMood = 'happy';
                } else {
                    secondaryMood = undefined;
                }

                set({
                    lover: {
                        ...lover,
                        emotions: newEmotions,
                        memories: [...(lover.memories || []), newMemory],
                        secondaryMood
                    }
                });
            },

            // Wave 10 Actions
            setCallState: (state) => {
                const { lover } = get();
                if (lover) set({ lover: { ...lover, callState: state } });
            },

            triggerIncomingCall: (reason) => {
                const { lover } = get();
                if (!lover || lover.callState !== 'idle') return;

                console.log(`[LoverStore] Triggering incoming call: ${reason}`);
                set({ lover: { ...lover, callState: 'ringing' } });
            },

            acceptCall: () => {
                const { lover } = get();
                if (!lover || lover.callState !== 'ringing') return;

                set({ lover: { ...lover, callState: 'connected' } });
                // We could launch a specific video or just change UI state here
            },

            declineCall: () => {
                const { lover, pushNotification } = get();
                if (!lover || lover.callState !== 'ringing') return;

                set({ lover: { ...lover, callState: 'idle' } });

                // Add Missed Call Notification
                pushNotification({
                    type: 'MISSED_CALL',
                    title: 'Missed Call',
                    message: `You missed a call from ${lover.name}.`,
                    priority: 'medium'
                });
            },

            addFact: (key, value) => set(state => {
                if (!state.lover) return state;
                return {
                    lover: {
                        ...state.lover,
                        longTermMemory: {
                            ...(state.lover.longTermMemory || {}),
                            [key]: value
                        }
                    }
                };
            }),

            startEpisode: (episodeId) => set(state => {
                if (!state.lover) return state;
                return { lover: { ...state.lover, currentEpisode: episodeId } };
            }),

            endEpisode: () => set(state => {
                if (!state.lover) return state;
                return { lover: { ...state.lover, currentEpisode: undefined } };
            }),

            addPhotoToGallery: (photo) => set(state => {
                if (!state.lover) return state;
                return {
                    lover: {
                        ...state.lover,
                        gallery: [...(state.lover.gallery || []), photo]
                    }
                };
            }),

            updateIntensity: (mood, intensity) => set(state => {
                if (!state.lover) return state;
                const newIntensity = { ...(state.lover.emotionalIntensity || {}) as any };
                newIntensity[mood] = intensity;
                return {
                    lover: {
                        ...state.lover,
                        emotionalIntensity: newIntensity
                    }
                };
            }),

            updateRelationship: (studyMinutesToday, isNewDay, currentStreak = 0) => {
                const { lover, addMemory } = get();
                if (!lover) return;

                let newStage = lover.stage;
                let newLevel = lover.relationshipLevel;
                let newMood = lover.mood;

                // --- MASTER CONTROL ALGORITHM (WEIGHTED) ---

                if (isNewDay) {
                    // Daily Check
                    if (studyMinutesToday > 30) {
                        // Good Study Day -> PRIDE
                        const weight = Math.min(1.0, 0.3 + (studyMinutesToday / 120)); // Max 1.0 at 2 hours
                        addMemory('STUDIED', 'PRIDE', weight, `Studied ${studyMinutesToday} mins`);

                        newLevel = Math.min(100, newLevel + 2);
                        newMood = 'happy';

                        // WAVE 3: STREAK MILESTONES
                        if (currentStreak === 3) {
                            addMemory('REASSURANCE', 'PRIDE', 0.5, "3-day study streak! I'm relying on you.");
                            newMood = 'happy';
                        } else if (currentStreak === 7) {
                            addMemory('REASSURANCE', 'JOY', 0.8, "7-day streak! You're amazing.");
                            newLevel = Math.min(100, newLevel + 5);
                            newMood = 'excited';
                        } else if (currentStreak === 21) {
                            addMemory('DEEP_TALK', 'JOY', 1.0, "21-day streak. Deep bond formed.");
                            newStage = 'deep_bond';
                        }
                    } else if (studyMinutesToday < 10) {
                        // Bad Study Day -> Check Patience Buffer first
                        const currentPatience = lover.emotions?.patience ?? 50;

                        // If "Simulated Life" is stressful, patience burns faster
                        const isStressed = lover.lifeState?.energyLevel && lover.lifeState.energyLevel < 40;
                        const burnRate = isStressed ? 30 : 15;

                        if (currentPatience > 20) {
                            // Burn patience instead of instant neglect
                            const newPatience = Math.max(0, currentPatience - burnRate);
                            // Temporarily save emotion change
                            // We need a cleaner way to update emotions partially without overriding addMemory.
                            // For now, we update state directly here as this is "Master Control"
                            const updatedEmotions = { ...lover.emotions, patience: newPatience };
                            set(state => ({ lover: { ...state.lover!, emotions: updatedEmotions } }));

                            addMemory('NEGLECTED', 'ANXIETY', 0.2, "Disappointed by study effort (Patience lowering)");
                        } else {
                            // Patience Gone -> FULL NEGLECT
                            addMemory('NEGLECTED', 'HURT', 0.6, "Consistently skipping study.");
                            newLevel = Math.max(0, newLevel - 5);
                            newMood = 'anxious';
                        }
                    } else if (studyMinutesToday > 45) {
                        // Good study reforshes Patience
                        const currentPatience = lover.emotions?.patience ?? 50;
                        const newPatience = Math.min(100, currentPatience + 25);
                        const updatedEmotions = { ...lover.emotions, patience: newPatience };
                        set(state => ({ lover: { ...state.lover!, emotions: updatedEmotions } }));
                    }
                } else {
                    // Intraday updates (micro-rewards)
                    if (studyMinutesToday > 60 && Math.random() > 0.8) {
                        // Bonus for long sessions
                        addMemory('STUDIED', 'JOY', 0.2, "Long session bonus");
                    }

                    // MOOD DECAY LOGIC (Every hour approx)
                    // If no big event, mood returns to baseline (CALM if stable, COLD if crisis)
                    const isIntenseMood = ['excited', 'anxious', 'jealous', 'happy'].includes(newMood);
                    if (isIntenseMood && Math.random() > 0.7) { // 30% chance to decay per check
                        newMood = 'calm';
                    }
                    // Silent Mode "Buy Out" Logic (Redemption)
                    if (studyMinutesToday > 30 && lover.silentModeUntil) {
                        addMemory('REASSURANCE', 'RELIEF', 0.8, "User earned forgiveness via study.");
                        set({ lover: { ...lover, silentModeUntil: undefined, mood: 'calm' } });
                    }

                    // Emotions are updated by addMemory calls, so we use the current lover.emotions for stage transitions
                    // Wait, addMemory calls 'set', so get().lover has properly updated emotions if addMemory ran synchronously?
                    // Zustand set is synchronous, so yes.
                    const currentEmotions = get().lover?.emotions || lover.emotions;

                    // --- STAGE TRANSITIONS ---
                    // 1. Stranger -> Interest
                    if (newStage === 'stranger' && currentEmotions.trust > 20) {
                        newStage = 'interest';
                    }
                    // 2. Interest -> Attachment
                    else if (newStage === 'interest' && currentEmotions.trust > 40 && newLevel > 30) {
                        newStage = 'attachment';
                    }
                    // 3. Attachment -> Possessive (or Stable depending on archetype)
                    else if (newStage === 'attachment' && currentEmotions.trust > 60) {
                        newStage = 'possessive'; // Default to possessive phase first as per request
                    }
                    // 4. Possessive -> Deep Bond
                    else if (newStage === 'possessive' && currentEmotions.trust > 80 && currentEmotions.neglect < 20) {
                        newStage = 'deep_bond';
                    }

                    // --- CRISIS & BREAKUP LOGIC ---
                    // Trigger Crisis
                    if (currentEmotions.neglect > currentEmotions.trust + 10 && newStage !== 'stranger') {
                        newStage = 'crisis';
                    }

                    // Trigger Breakup (Cold Phase)
                    if (newStage === 'crisis' && currentEmotions.neglect > 80) {
                        newStage = 'breakup';
                    }

                    // Recovery from Crisis
                    if (newStage === 'crisis' && currentEmotions.trust > currentEmotions.neglect) {
                        newStage = 'stable';
                    }

                    // Recovery from Breakup (Harder)
                    if (newStage === 'breakup' && currentEmotions.trust > 90 && currentEmotions.neglect < 10) {
                        newStage = 'stable';
                        newMood = 'excited'; // Reunion excitement
                    }

                    // If neglect is excessively high, trigger 'cold' mood
                    if (currentEmotions.neglect > 70) newMood = 'cold';

                    set({
                        lover: {
                            ...lover,
                            stage: newStage,
                            relationshipLevel: newLevel,
                            lastInteraction: Date.now(),
                            mood: newMood
                        }
                    });
                }
            },

            recordInteraction: (type, studyMinutesToday = 0, studyStreak = 0) => {
                const { lover, addMemory } = get();
                if (!lover) return;

                // WAVE 0 ENFORCEMENT: No Romance Without Study
                if (studyMinutesToday < 5 && type !== 'distracted') {
                    // If user hasn't studied at least 5 mins, interactions are COLD or IGNORED.
                    if (Math.random() > 0.7) {
                        addMemory('NEGLECTED', 'ANXIETY', 0.1, "Tried to chat without studying.");
                        set({ lover: { ...lover, mood: 'cold' } });
                    }
                    return; // STRICT BLOCK
                }

                // ANTI-FARMING GUARD
                const interactionCost = 10;
                const allowedInteractions = Math.floor(studyMinutesToday / interactionCost) + 5;
                const totalEmotionalInteractions = lover.emotions.deep_talks + lover.emotions.reassurance;

                const isFarming = totalEmotionalInteractions > allowedInteractions;

                // WAVE 3 ARC LOGIC: ACADEMIC RIVALS
                if (lover.relationshipArc?.type === 'ACADEMIC_RIVALS') {
                    if ((type === 'emotional' || type === 'reassurance') && studyStreak < 3) {
                        addMemory('NEGLECTED', 'HURT', 0.5, "Affection rejected - Low streak");
                        set({ lover: { ...lover, mood: 'cold' } });
                        return;
                    }
                }

                let newMood = lover.mood;

                if (type === 'emotional') {
                    if (isFarming) {
                        if (Math.random() > 0.8) addMemory('DEEP_TALK', 'RELIEF', 0.1, "Forced deep talk");
                    } else {
                        addMemory('DEEP_TALK', 'RELIEF', 0.3, "Meaningful conversation");
                        newMood = 'calm';
                    }
                } else if (type === 'reassurance') {
                    if (isFarming) {
                        // Dampened
                    } else {
                        addMemory('REASSURANCE', 'JOY', 0.4, "Reassured partner");
                        newMood = 'happy';
                    }
                } else if (type === 'distracted') {
                    // Distractions always hurt
                    if (lover.archetype === 'possessive' || lover.archetype === 'jealous') {
                        addMemory('DISTRACTED', 'ANXIETY', 0.4, "Distracted during time together");
                        newMood = 'jealous';
                    } else {
                        addMemory('DISTRACTED', 'ANXIETY', 0.2, "Distracted");
                        newMood = 'anxious';
                    }
                }

                // Wave 2.3: Mood Conflict Calculation (Re-run on interaction)
                let secondaryMood = lover.secondaryMood;
                if (lover.emotions.trust > 60 && lover.emotions.neglect > 40) {
                    secondaryMood = 'happy';
                } else {
                    secondaryMood = undefined;
                }

                set({
                    lover: {
                        ...lover,
                        mood: newMood,
                        secondaryMood,
                        lastInteraction: Date.now() // Record valid interaction
                    }
                });
            },

            // Wave 1 Implementations
            setMood: (mood) => {
                const { lover } = get();
                if (lover) set({ lover: { ...lover, mood } });
            },

            activateSilentMode: (durationHours) => {
                const { lover } = get();
                if (!lover) return;
                const until = Date.now() + (durationHours * 60 * 60 * 1000);
                set({ lover: { ...lover, silentModeUntil: until, mood: 'cold' } });
            },

            checkSilentMode: () => {
                const { lover } = get();
                if (!lover || !lover.silentModeUntil) return false;

                // Check if time has passed
                if (Date.now() > lover.silentModeUntil) {
                    // Auto-release
                    set({ lover: { ...lover, silentModeUntil: undefined, mood: 'calm' } });
                    return false;
                }
                return true;
            },

            deleteLover: () => set({ lover: null, chatHistory: [], lastActive: Date.now() }),

            getStageDescription: () => {
                const { lover } = get();
                if (!lover) return "Unknown";

                switch (lover.stage) {
                    case 'stranger': return "You recently met. Keep studying to impress them.";
                    case 'interest': return "They are curious about you. Don't slack off.";
                    case 'attachment': return "A bond is forming. Consistency is key.";
                    case 'possessive': return "They are obsessed with your progress. Be careful.";
                    case 'deep_bond': return "Unbreakable bond. You are a team.";
                    case 'crisis': return "Relationship in danger! Study HARD to fix this.";
                    case 'breakup': return "It's over... unless you prove you've changed.";
                    case 'stable': return "A healthy, balanced partnership.";
                    case 'mature_partnership': return "Growth achieved. Paths diverged.";
                    default: return "Unknown";
                }
            }
        }),
        {
            name: 'lover-storage',
            storage: createJSONStorage(() => localStorage), // Persist to local storage
            partialize: (state) => ({
                lover: state.lover,
                chatHistory: state.chatHistory,
                // Persist State
                lastActive: state.lastActive
            }),
        }
    )
);
