import { useEffect, useState } from "react";
import { 
    GoogleAuthProvider, 
    signInWithCredential, 
    signInWithEmailAndPassword, 
    createUserWithEmailAndPassword,
    updateProfile
} from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useAppStore } from "@/store/useAppStore";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Loader2, Mail, Lock, User, ArrowRight } from "lucide-react";
import { SEO } from "@/components/SEO";
import { motion, AnimatePresence } from "framer-motion";
import { Capacitor } from "@capacitor/core";
import { GoogleAuth } from '@codetrix-studio/capacitor-google-auth';
import { cn } from "@/lib/utils";

export default function Login() {
    const navigate = useNavigate();
    const setUser = useAppStore((state) => state.setUser);
    const isNative = Capacitor.isNativePlatform();

    const [loading, setLoading] = useState(false);
    const [mode, setMode] = useState<'signin' | 'signup'>('signin');
    
    // Form State
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [name, setName] = useState("");
    const [error, setError] = useState("");

    const handleAuth = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError("");

        try {
            if (mode === 'signup') {
                const userCredential = await createUserWithEmailAndPassword(auth, email, password);
                if (name) {
                    await updateProfile(userCredential.user, { displayName: name });
                }
                const { uid, email: userEmail, displayName, photoURL } = userCredential.user;
                setUser({ uid, email: userEmail, displayName: name || displayName, photoURL });
            } else {
                const userCredential = await signInWithEmailAndPassword(auth, email, password);
                const { uid, email: userEmail, displayName, photoURL } = userCredential.user;
                setUser({ uid, email: userEmail, displayName, photoURL });
            }
            navigate("/");
        } catch (err: any) {
            console.error("Auth Error:", err);
            const code = err.code;
            if (code === 'auth/user-not-found' || code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
                setError("Invalid email or password.");
            } else if (code === 'auth/email-already-in-use') {
                setError("An account already exists with this email.");
            } else if (code === 'auth/weak-password') {
                setError("Password should be at least 6 characters.");
            } else {
                setError("Authentication failed. Please check your connection.");
            }
        } finally {
            setLoading(false);
        }
    };

    const handleGoogleLogin = async () => {
        setLoading(true);
        setError("");
        try {
            if (isNative) {
                await GoogleAuth.initialize({
                    clientId: '363077965220-lcgqpijo865olq9o9fbmp8ls8vbjq47q.apps.googleusercontent.com',
                    scopes: ['profile', 'email'],
                    grantOfflineAccess: true,
                });
                const googleUser = await GoogleAuth.signIn();
                const credential = GoogleAuthProvider.credential(googleUser.authentication.idToken);
                await signInWithCredential(auth, credential);
            } else {
                const { signInWithPopup } = await import("firebase/auth");
                const provider = new GoogleAuthProvider();
                await signInWithPopup(auth, provider);
            }

            const user = auth.currentUser;
            if (user) {
                const { uid, email, displayName, photoURL } = user;
                setUser({ uid, email, displayName, photoURL });
                navigate("/");
            }
        } catch (err: any) {
            console.error("Google Auth Error:", err);
            setError("Google sign-in failed.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div 
            className="relative w-full h-[100dvh] flex items-center justify-center bg-[#020617] overflow-hidden"
            style={{ paddingTop: 'var(--safe-area-inset-top)' }}
        >
            <SEO title={mode === 'signin' ? "Sign In" : "Create Account"} description="Access the CORE learning engine." />

            {/* Premium Static Background Gradient */}
            <div className="absolute inset-0 z-0">
                <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-cyan-500/10 blur-[120px] rounded-full" />
                <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-indigo-500/10 blur-[120px] rounded-full" />
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,#020617_100%)]" />
            </div>

            {/* Auth Container */}
            <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="z-10 w-full max-w-[400px] p-6"
            >
                <div className="flex flex-col items-center gap-8">
                    
                    {/* Header */}
                    <div className="flex flex-col items-center text-center gap-3">
                        <div className="w-20 h-20 rounded-3xl bg-white/5 border border-white/10 flex items-center justify-center shadow-2xl backdrop-blur-sm">
                            <img src="/logo.png" alt="CORE" className="w-12 h-12 object-contain" />
                        </div>
                        <div className="space-y-1">
                            <h1 className="text-3xl font-black tracking-tighter text-white">
                                {mode === 'signin' ? 'Welcome Back' : 'Join the CORE'}
                            </h1>
                            <p className="text-slate-400 text-sm font-medium">
                                {mode === 'signin' ? 'Enter your credentials to continue' : 'Create an account to start learning'}
                            </p>
                        </div>
                    </div>

                    {/* Mode Toggle */}
                    <div className="w-full h-12 p-1 bg-white/5 border border-white/10 rounded-2xl flex relative overflow-hidden">
                        <motion.div 
                            className="absolute top-1 bottom-1 bg-white/10 rounded-xl shadow-lg border border-white/10"
                            animate={{ 
                                left: mode === 'signin' ? '4px' : 'calc(50% + 2px)',
                                right: mode === 'signin' ? 'calc(50% + 2px)' : '4px'
                            }}
                            transition={{ type: "spring", stiffness: 400, damping: 30 }}
                        />
                        <button 
                            type="button"
                            onClick={() => setMode('signin')}
                            className={cn(
                                "flex-1 z-10 text-xs font-bold transition-colors",
                                mode === 'signin' ? "text-white" : "text-slate-500"
                            )}
                        >
                            Log In
                        </button>
                        <button 
                            type="button"
                            onClick={() => setMode('signup')}
                            className={cn(
                                "flex-1 z-10 text-xs font-bold transition-colors",
                                mode === 'signup' ? "text-white" : "text-slate-500"
                            )}
                        >
                            Sign Up
                        </button>
                    </div>

                    {/* Form */}
                    <form onSubmit={handleAuth} className="w-full space-y-4">
                        <AnimatePresence mode="wait">
                            {mode === 'signup' && (
                                <motion.div 
                                    key="signup-name"
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    exit={{ opacity: 0, height: 0 }}
                                    className="relative group/input"
                                >
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-500 group-focus-within/input:text-cyan-400 transition-colors">
                                        <User className="h-5 w-5" />
                                    </div>
                                    <input
                                        type="text"
                                        placeholder="Full Name"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        className="w-full h-14 pl-12 pr-4 bg-white/5 border border-white/10 rounded-2xl text-white placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500/20 transition-all text-sm font-medium"
                                        required
                                    />
                                </motion.div>
                            )}
                        </AnimatePresence>

                        <div className="relative group/input">
                            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-500 group-focus-within/input:text-cyan-400 transition-colors">
                                <Mail className="h-5 w-5" />
                            </div>
                            <input
                                type="email"
                                placeholder="Email Address"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full h-14 pl-12 pr-4 bg-white/5 border border-white/10 rounded-2xl text-white placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500/20 transition-all text-sm font-medium"
                                required
                            />
                        </div>

                        <div className="relative group/input">
                            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-500 group-focus-within/input:text-cyan-400 transition-colors">
                                <Lock className="h-5 w-5" />
                            </div>
                            <input
                                type="password"
                                placeholder="Password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full h-14 pl-12 pr-4 bg-white/5 border border-white/10 rounded-2xl text-white placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/20 transition-all text-sm font-medium"
                                required
                            />
                        </div>

                        {error && (
                            <motion.p 
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                className="text-xs font-bold text-rose-400 px-1"
                            >
                                {error}
                            </motion.p>
                        )}

                        <Button
                            type="submit"
                            disabled={loading}
                            className="w-full h-14 bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white border-0 rounded-2xl transition-all hover:scale-[1.01] active:scale-[0.99] shadow-xl shadow-cyan-600/20 group"
                        >
                            {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : (
                                <>
                                    <span className="font-black tracking-wide text-sm uppercase">
                                        {mode === 'signin' ? 'Sign In' : 'Create Account'}
                                    </span>
                                    <ArrowRight className="h-4 w-4 ml-2 group-hover:translate-x-1 transition-transform" />
                                </>
                            )}
                        </Button>
                    </form>

                    <div className="w-full flex items-center gap-4">
                        <div className="flex-1 h-[1px] bg-white/5" />
                        <span className="text-[10px] text-slate-700 font-black uppercase tracking-[0.2em]">OR</span>
                        <div className="flex-1 h-[1px] bg-white/5" />
                    </div>

                    {/* Social Auth */}
                    <div className="w-full space-y-3">
                        <Button
                            onClick={handleGoogleLogin}
                            disabled={loading}
                            variant="outline"
                            className="w-full h-12 bg-transparent hover:bg-white/5 border-white/10 text-slate-300 rounded-2xl transition-all flex items-center justify-center gap-3"
                        >
                            <svg className="h-5 w-5" viewBox="0 0 24 24">
                                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
                                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                            </svg>
                            <span className="text-xs font-bold tracking-wide">Continue with Google</span>
                        </Button>
                    </div>

                    {/* Footer Links */}
                    <div className="text-center opacity-40 hover:opacity-100 transition-opacity">
                        <p className="text-[10px] text-slate-500 font-medium">
                            By continuing, you verify compliance with the <br /> 
                            <span className="text-cyan-400 cursor-pointer hover:underline text-[11px] font-bold">Nexus Security Protocols</span>
                        </p>
                    </div>
                </div>
            </motion.div>
        </div>
    );
}
