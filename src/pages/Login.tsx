import { useEffect, useRef, useState } from "react";
import { signInWithPopup, GoogleAuthProvider } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useAppStore } from "@/store/useAppStore";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { SEO } from "@/components/SEO";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";

export default function Login() {
    const navigate = useNavigate();
    const setUser = useAppStore((state) => state.setUser);
    const canvasRef = useRef<HTMLCanvasElement>(null);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    // --- 3D Geometric Lattice Animation (Structured) ---
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        let width = canvas.width = window.innerWidth;
        let height = canvas.height = window.innerHeight;

        // Configuration
        const gridSize = 50; // Increased spacing
        const range = 6; // Increased range for wider coverage (13x13x13 grid roughly)
        // Note: range 6 = ~2200 points. We need to be careful with performance.
        // Let's spawn points based on viewport coverage instead of fixed range? 
        // For now, fixed range with wider spacing is safer/easier.

        const rotationSpeed = 0.0005; // Slower rotation for massive scale

        interface Point3D {
            x: number;
            y: number;
            z: number;
            baseX: number;
            baseY: number;
            baseZ: number;
            color: string;
        }

        const points: Point3D[] = [];

        // Initialize structured GRID covering a larger area
        // We create a cube of points centered at 0,0,0
        for (let x = -range; x <= range; x++) {
            for (let y = -range; y <= range; y++) {
                for (let z = -range; z <= range; z++) {
                    // Skip some internal points to make it less dense if needed, 
                    // or keep purely dense grid for "matrix" look.
                    // Actually, a perfect grid looks best for "geometric".

                    // Relax the "cut corners" to fill the screen corners better
                    // if (Math.abs(x) + Math.abs(y) + Math.abs(z) > range * 2.0) continue; 

                    const px = x * gridSize * 1.8; // Spread out more
                    const py = y * gridSize * 1.8;
                    const pz = z * gridSize * 1.8;

                    points.push({
                        x: px, y: py, z: pz,
                        baseX: px, baseY: py, baseZ: pz,
                        color: `hsla(180, 100%, 70%, 0.6)` // Slightly more transparent for density
                    });
                }
            }
        }

        let angleX = 0;
        let angleY = 0;

        const animate = () => {
            // Clean dark background
            ctx.fillStyle = "#020617";
            ctx.fillRect(0, 0, width, height);

            angleX += rotationSpeed;
            angleY += rotationSpeed;

            const projectedPoints: { x: number; y: number; z: number; color: string }[] = [];

            // 1. Rotate & Project
            for (let i = 0; i < points.length; i++) {
                const p = points[i];

                // Rotation Y
                const cy = Math.cos(angleY);
                const sy = Math.sin(angleY);
                let x = p.baseX * cy + p.baseZ * sy;
                let z = -p.baseX * sy + p.baseZ * cy;
                let y = p.baseY;

                // Rotation X
                const cx = Math.cos(angleX);
                const sx = Math.sin(angleX);
                let yTemp = y * cx - z * sx;
                z = y * sx + z * cx;
                y = yTemp;

                // Perspective Projection
                // Adjust persepctive to feel "inside" the grid
                const perspective = 600;
                // Don't push back (+500), let it come close
                const scale = perspective / (perspective + z);

                const px = x * scale + width / 2;
                const py = y * scale + height / 2;

                // Culling: Only draw what's in front and within reasonable bounds
                if (z > -perspective + 10 && scale > 0) {
                    projectedPoints.push({ x: px, y: py, z, color: p.color });
                }
            }

            // 2. Draw Connections (Structured)
            ctx.lineWidth = 0.5; // Thinner lines for elegance
            for (let i = 0; i < projectedPoints.length; i++) {
                const p1 = projectedPoints[i];

                // Draw Dots 
                const size = Math.max(0.5, 2 * (1000 / (1000 + p1.z))); // Size based on depth
                ctx.fillStyle = p1.color;
                ctx.beginPath();
                ctx.arc(p1.x, p1.y, size, 0, Math.PI * 2);
                ctx.fill();

                // Connect
                // Optimization: Only check a subset or use visual distance
                for (let j = i + 1; j < projectedPoints.length; j++) {
                    const p2 = projectedPoints[j];
                    const dx = p1.x - p2.x;
                    const dy = p1.y - p2.y;

                    // Simple screen-space distance check for visual connectivity
                    // Since it's a grid, neighbors are predictable, but screen-space is easiest for "cool info-viz" look
                    // Increased connection distance for larger grid spacing
                    if (Math.abs(dx) < 60 && Math.abs(dy) < 60) {
                        const dist = Math.sqrt(dx * dx + dy * dy);
                        if (dist < 60) {
                            const alpha = (1 - dist / 60) * 0.15;
                            ctx.strokeStyle = `rgba(34, 211, 238, ${alpha})`;
                            ctx.beginPath();
                            ctx.moveTo(p1.x, p1.y);
                            ctx.lineTo(p2.x, p2.y);
                            ctx.stroke();
                        }
                    }
                }
            }

            requestAnimationFrame(animate);
        };

        const animationId = requestAnimationFrame(animate);

        const handleResize = () => {
            width = canvas.width = window.innerWidth;
            height = canvas.height = window.innerHeight;
        };

        window.addEventListener("resize", handleResize);
        return () => {
            cancelAnimationFrame(animationId);
            window.removeEventListener("resize", handleResize);
        };
    }, []);

    // --- 3D Parallax Tilt Effect ---
    const x = useMotionValue(0);
    const y = useMotionValue(0);

    const mouseX = useSpring(x, { stiffness: 100, damping: 10 });
    const mouseY = useSpring(y, { stiffness: 100, damping: 10 });

    const rotateX = useTransform(mouseY, [-0.5, 0.5], ["5deg", "-5deg"]);
    const rotateY = useTransform(mouseX, [-0.5, 0.5], ["-5deg", "5deg"]);

    const handleMouseMove = (e: React.MouseEvent) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const width = rect.width;
        const height = rect.height;
        const mouseXVal = e.clientX - rect.left;
        const mouseYVal = e.clientY - rect.top;
        x.set(mouseXVal / width - 0.5);
        y.set(mouseYVal / height - 0.5);
    };

    const handleMouseLeave = () => {
        x.set(0);
        y.set(0);
    };

    const handleGoogleLogin = async () => {
        setLoading(true);
        setError("");
        try {
            const provider = new GoogleAuthProvider();
            const result = await signInWithPopup(auth, provider);
            const { uid, email, displayName, photoURL } = result.user;
            setUser({ uid, email, displayName, photoURL });
            navigate("/");
        } catch (err: any) {
            console.error("Google Sign-In Error:", err);
            if (err.code === 'auth/unauthorized-domain') {
                setError("Domain unauthorized. Check Firebase Console.");
            } else if (err.code === 'auth/popup-closed-by-user') {
                setError("Sign-in cancelled.");
            } else {
                setError("Authentication failed.");
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div
            className="relative w-full h-[100dvh] overflow-hidden flex items-center justify-center bg-slate-950 perspective-[1000px]"
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
        >
            <SEO title="Login" description="Enter the knowledge verse." />

            {/* Background Mesh */}
            <canvas ref={canvasRef} className="absolute inset-0 z-0" />

            {/* Gradient Overlay */}
            <div className="absolute inset-0 z-[1] bg-[radial-gradient(circle_at_center,transparent_0%,rgba(2,6,23,0.8)_100%)] pointer-events-none" />

            {/* Floating Content */}
            <motion.div
                style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
                className="z-10 relative flex flex-col items-center justify-center"
                initial={{ scale: 0.9, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: "circOut" }}
            >
                <div className="flex flex-col items-center gap-8 p-4">

                    {/* Floating Logo */}
                    <div className="flex flex-col items-center text-center gap-4">
                        <motion.div
                            className="w-32 h-32 relative flex items-center justify-center" // Increased size slightly for emphasis
                            animate={{ y: [0, -10, 0] }}
                            transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
                        >
                            {/* No background glow, just the raw image */}
                            <img src="/logo.png" alt="LearnEng" className="w-full h-full object-contain relative z-10" />
                        </motion.div>

                        <div className="space-y-2">
                            <h1 className="text-4xl font-bold tracking-widest text-transparent bg-clip-text bg-gradient-to-br from-cyan-400 via-white to-purple-400 drop-shadow-[0_0_10px_rgba(34,211,238,0.5)] select-none font-mono">
                                NEURAL LINK
                            </h1>
                            <p className="text-[10px] text-cyan-200/60 font-medium tracking-[0.4em] uppercase select-none animate-pulse">
                                Awaiting Identity Confirmation
                            </p>
                        </div>
                    </div>

                    {/* Button */}
                    <div className="w-[300px] space-y-4">
                        <Button
                            size="lg"
                            disabled={loading}
                            onClick={handleGoogleLogin}
                            className="w-full h-14 bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/10 text-white transition-all shadow-[0_0_20px_rgba(0,0,0,0.2)] hover:shadow-[0_0_30px_rgba(99,102,241,0.5)] hover:scale-[1.02] active:scale-[0.98] rounded-full group/btn overflow-hidden"
                        >
                            {loading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : (
                                <svg className="mr-3 h-5 w-5" aria-hidden="true" focusable="false" data-prefix="fab" data-icon="google" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 488 512">
                                    <path fill="currentColor" d="M488 261.8C488 403.3 391.1 504 248 504 110.8 504 0 393.2 0 256S110.8 8 248 8c66.8 0 123 24.5 166.3 64.9l-67.5 64.9C258.5 52.6 94.3 116.6 94.3 256c0 86.5 69.1 156.6 153.7 156.6 98.2 0 135-70.4 140.8-106.9H248v-85.3h236.1c2.3 12.7 3.9 24.9 3.9 41.4z"></path>
                                </svg>
                            )}
                            <span className="font-bold tracking-wide text-lg">Continue with Google</span>
                        </Button>

                        {error && (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: "auto" }}
                                className="text-xs font-medium text-rose-400 text-center bg-rose-500/10 py-2 px-3 rounded-full border border-rose-500/20"
                            >
                                {error}
                            </motion.div>
                        )}
                    </div>
                </div>
            </motion.div>

            {/* Footer */}
            <div className="absolute bottom-6 text-center z-10 opacity-30">
                <p className="text-[10px] uppercase tracking-[0.2em] text-white font-light">Secure Access • AI Powered</p>
            </div>
        </div>
    );
}
