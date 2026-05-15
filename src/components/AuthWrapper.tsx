import { useEffect } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth, isSignInWithEmailLink, signInWithEmailLink } from "@/lib/firebase";
import { useAppStore } from "@/store/useAppStore";
import { App } from "@capacitor/app";
import { toast } from "sonner";
import { loadApiKeys } from "@/lib/key-vault-service";

export const AuthWrapper = ({ children }: { children: React.ReactNode }) => {
    const { setUser, loadFromCloud, syncToCloud, setAISettings, aiSettings } = useAppStore();

    // 1. Listen for Auth Changes & Load Data
    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (user) {
                const { uid, email, displayName, photoURL } = user;
                const userData = { uid, email, displayName, photoURL };
                setUser(userData);
                console.log("☁️ User logged in, loading cloud data...");
                await loadFromCloud(userData);

                // 🔐 Load encrypted API keys from Firestore vault
                try {
                    console.log("🔑 Loading API keys from secure vault...");
                    const vault = await loadApiKeys(uid);
                    if (Object.keys(vault).some(k => k !== 'updatedAt' && (vault as any)[k])) {
                        setAISettings({
                            groqApiKey: vault.groqKey || aiSettings.groqApiKey,
                            openaiApiKey: vault.openaiKey || aiSettings.openaiApiKey,
                            youtubeApiKey: vault.youtubeKey || aiSettings.youtubeApiKey,
                        });
                        console.log("✅ API keys loaded from vault into store.");
                    }
                } catch (err) {
                    console.warn("⚠️ Could not load keys from vault:", err);
                }
            } else {
                setUser(null);
                console.log("👋 User logged out.");
            }
        });

        return () => unsubscribe();
    }, [setUser, loadFromCloud]);

    
    // 2. Listen for Deep Links (Firebase Email Link Auth)
    useEffect(() => {
        const handleDeepLink = async (data: { url: string }) => {
            const { url } = data;
            console.log("🔗 Deep Link captured:", url);

            if (isSignInWithEmailLink(auth, url)) {
                let email = window.localStorage.getItem('emailForSignIn');
                
                // If email is missing, we might need to prompt the user (fallback)
                if (!email) {
                    console.warn("📧 Email for sign-in not found in local storage.");
                    // In a real app, you might show a modal to ask for the email again.
                    return;
                }

                try {
                    toast.loading("Completing sign-in...", { id: "email-link-auth" });
                    await signInWithEmailLink(auth, email, url);
                    window.localStorage.removeItem('emailForSignIn');
                    toast.success("Successfully signed in!", { id: "email-link-auth" });
                } catch (error: any) {
                    console.error("❌ Email link sign-in error:", error);
                    toast.error("Failed to sign in with email link.", { id: "email-link-auth" });
                }
            }
        };

        const listener = App.addListener('appUrlOpen', handleDeepLink);
        
        // Also check if the app was started via a deep link
        App.getLaunchUrl().then((launchUrl) => {
            if (launchUrl) {
                handleDeepLink(launchUrl);
            }
        });

        return () => {
            listener.then(l => l.remove());
        };
    }, []);

    // 3. Auto-Sync on Store Changes (Debounced)
    useEffect(() => {
        const unsubscribeBox = useAppStore.subscribe((state) => {
            // Check if user is logged in
            if (state.user) {
                // We use a simpler debounce here or just call sync
                // For better performance, we'd use a real debounce, but let's rely on
                // a simple timeout implementation for now to avoid rapid writes.
                // However, subscription fires on *every* store change.
                // A better approach for "save on change" is usually middleware or a dedicated effect with debounce.
            }
        });

        // Let's use a simpler approach: A periodic sync or a debounced effect on critical state pieces.
        // But since the store is large, subscription is best.

        let timeout: any;

        const unsub = useAppStore.subscribe((state, prevState) => {
            if (state.user) {
                clearTimeout(timeout);
                timeout = setTimeout(() => {
                    console.log("☁️ Syncing changes to cloud...");
                    syncToCloud();
                }, 5000); // Sync after 5 seconds of inactivity
            }
        });

        return () => {
            unsub();
            clearTimeout(timeout);
        };
    }, [syncToCloud]);

    return <>{children}</>;
};
