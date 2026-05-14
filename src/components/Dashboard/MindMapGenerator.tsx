import { useState, useCallback, useEffect } from "react";
import ReactFlow, {
    useNodesState,
    useEdgesState,
    Controls,
    Background,
    ReactFlowProvider,
} from "reactflow";
import type { Node, Edge } from "reactflow";
import "reactflow/dist/style.css";
import { toPng } from "html-to-image";
import { Download, Brain, Loader2, X, AlertTriangle, Save } from "lucide-react";
import { useNavigate } from "react-router-dom";

import {
    Dialog,
    DialogContent,
    DialogTitle,
    DialogDescription,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { generateMindMap, expandMindMapNode } from "@/lib/ai-service";
import { useAppStore } from "@/store/useAppStore";

import { Handle, Position as HandlePosition } from "reactflow";
import { motion } from "framer-motion";

// --- Futuristic Node Component ---
const FuturisticNode = ({ data }: { data: { label: string; isRoot?: boolean; level?: number; onExpand?: () => void; isExpanding?: boolean } }) => {
    const isRoot = data.isRoot;
    const level = data.level ?? 2; // Default to level 2 if undefined

    // Determine colors based on hierarchy level
    // Level 0 (Root): Golden/Amber
    // Level 1: Vibrant Blue/Cyan
    // Level 2: Rich Purple/Pink
    // Level 3+: Emerald/Teal
    let bgGradient = "";
    let shadowClass = "";

    if (level === 0) {
        bgGradient = "from-amber-500 to-orange-600";
        shadowClass = "shadow-amber-500/50";
    } else if (level === 1) {
        bgGradient = "from-blue-600 to-indigo-700";
        shadowClass = "shadow-blue-500/40";
    } else if (level === 2) {
        bgGradient = "from-fuchsia-600 to-purple-700";
        shadowClass = "shadow-fuchsia-500/40";
    } else {
        bgGradient = "from-emerald-600 to-teal-700";
        shadowClass = "shadow-emerald-500/40";
    }

    const isExpanding = data.isExpanding;

    return (
        <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            whileHover={{ scale: 1.05 }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
            className={`relative group ${isRoot ? 'z-50' : 'z-40'}`}
        >
            {/* Main Colorful Card - Modern, Borderless, Rounded */}
            <div className={`relative flex items-center justify-center 
                ${isRoot ? 'min-w-[320px] min-h-[140px]' : 'min-w-[260px] min-h-[100px]'}
                px-6 py-4 
                bg-gradient-to-br ${bgGradient}
                rounded-3xl shadow-xl hover:shadow-2xl ${shadowClass}
                ring-1 ring-white/10
                transition-all duration-300`}
            >
                {/* Handles - Invisible center handles for star layout */}
                <Handle type="target" position={HandlePosition.Top} className="!w-0 !h-0 !opacity-0" />
                <Handle type="source" position={HandlePosition.Bottom} className="!w-0 !h-0 !opacity-0" />

                {/* Typography */}
                <div className="text-center z-10 w-full overflow-hidden">
                    <h3 className={`font-bold text-white drop-shadow-md
                        ${isRoot ? 'text-3xl tracking-widest uppercase' : 'text-lg md:text-xl tracking-wide'}`}
                    >
                        {data.label}
                    </h3>
                </div>

                {/* Expansion Button - Only show for non-root nodes or if desired */}
                {!isRoot && (
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            data.onExpand?.();
                        }}
                        disabled={isExpanding}
                        className={`absolute -bottom-3 left-1/2 transform -translate-x-1/2 
                            w-6 h-6 flex items-center justify-center rounded-full 
                            bg-white text-${level === 1 ? 'blue' : 'purple'}-600 
                            shadow-md hover:scale-110 active:scale-95 transition-all
                            ${isExpanding ? 'animate-spin' : ''}`}
                    >
                        {isExpanding ? <Loader2 className="w-3 h-3" /> : '+'}
                    </button>
                )}
            </div>
        </motion.div>
    );
};

// --- Weighted Subtree Radial Layout Helper ---

interface TreeInfo {
    id: string;
    children: TreeInfo[];
    weight: number; // Number of leaf nodes/width needed
}

const getLayoutedElements = (nodes: Node[], edges: Edge[]) => {
    if (nodes.length === 0) return { nodes, edges };

    // 1. Build Adjacency & Identify Root
    const adjacency: Record<string, string[]> = {};
    edges.forEach(edge => {
        if (!adjacency[edge.source]) adjacency[edge.source] = [];
        if (!adjacency[edge.target]) adjacency[edge.target] = [];
        adjacency[edge.source].push(edge.target);
        adjacency[edge.target].push(edge.source);
    });

    const rootNode = nodes.find(n => n.id === 'root') || nodes[0];
    if (!rootNode) return { nodes, edges };

    // 2. Build Tree Structure (BFS to direct arrows properly for layout)
    const tree: Record<string, string[]> = {}; // Parent -> Children
    const visitedForTree = new Set<string>([rootNode.id]);
    const queueForTree = [rootNode.id];

    while (queueForTree.length > 0) {
        const curr = queueForTree.shift()!;
        tree[curr] = [];
        const neighbors = adjacency[curr] || [];
        neighbors.forEach(nId => {
            if (!visitedForTree.has(nId)) {
                visitedForTree.add(nId);
                tree[curr].push(nId);
                queueForTree.push(nId);
            }
        });
    }

    // 3. Compute Subtree Weights (DFS)
    // Weight = number of leaf nodes in this branch (minimum 1)
    const getWeight = (nodeId: string): number => {
        const children = tree[nodeId] || [];
        if (children.length === 0) return 1;
        return children.reduce((acc, childId) => acc + getWeight(childId), 0);
    };

    // Store weights to avoid re-calculating
    const weights: Record<string, number> = {};
    Object.keys(tree).forEach(id => {
        // We actually only need to calc this recursively, but let's just do it on demand or memoize
        // For simplicity, let's just use the recursive function which is fast enough for <100 nodes
    });

    // 4. Layout Pass (DFS with Angular Range)
    const newNodes = [...nodes];
    const positions: Record<string, { x: number, y: number, angle: number }> = {};

    // Initialize Root
    positions[rootNode.id] = { x: 0, y: 0, angle: 0 };
    const rootNodeInArray = newNodes.find(n => n.id === rootNode.id);
    if (rootNodeInArray) rootNodeInArray.data = { ...rootNodeInArray.data, level: 0, isRoot: true };

    const layoutQueue: { id: string, level: number, angleStart: number, angleEnd: number }[] = [];

    // Root has full 2PI
    layoutQueue.push({ id: rootNode.id, level: 0, angleStart: 0, angleEnd: Math.PI * 2 });

    const BASE_RADIUS = 350;
    const LEVEL_INCREMENT = 280;

    while (layoutQueue.length > 0) {
        const { id, level, angleStart, angleEnd } = layoutQueue.shift()!;

        const children = tree[id] || [];
        if (children.length === 0) continue;

        const totalWeight = children.reduce((acc, cId) => acc + getWeight(cId), 0);

        let currentStart = angleStart;
        const totalArc = angleEnd - angleStart;

        children.forEach(childId => {
            const childWeight = getWeight(childId);
            // Proportional Angle
            const childArc = (childWeight / totalWeight) * totalArc;

            // Center element in its allowed sector
            const midAngle = currentStart + (childArc / 2);
            const radius = BASE_RADIUS + (level * LEVEL_INCREMENT);

            const x = Math.cos(midAngle) * radius;
            const y = Math.sin(midAngle) * radius;

            positions[childId] = { x, y, angle: midAngle };

            // Update Node
            const nodeIndex = newNodes.findIndex(n => n.id === childId);
            if (nodeIndex !== -1) {
                newNodes[nodeIndex] = {
                    ...newNodes[nodeIndex],
                    position: { x, y },
                    data: {
                        ...newNodes[nodeIndex].data,
                        level: level + 1,
                        angle: midAngle
                    }
                };
            }

            // Push to queue
            layoutQueue.push({
                id: childId,
                level: level + 1,
                angleStart: currentStart,
                angleEnd: currentStart + childArc
            });

            currentStart += childArc;
        });
    }

    // Handle Orphans (unreachable nodes)
    const reachable = new Set(Object.keys(positions));
    const orphans = newNodes.filter(n => !reachable.has(n.id));
    orphans.forEach((node, i) => {
        const angle = (i / orphans.length) * 2 * Math.PI;
        node.position = {
            x: Math.cos(angle) * 1500,
            y: Math.sin(angle) * 1500
        };
        node.data = { ...node.data, level: 99 };
    });

    return { nodes: newNodes, edges };
};



const sanitizeNodes = (nodes: any[]): Node[] => {
    if (!Array.isArray(nodes)) return [];
    return nodes.filter(n => n && typeof n === 'object').map((n, i) => {
        // Fallback label logic
        const label = n.data?.label || n.label || 'Untitled Node';

        return {
            ...n,
            id: n.id || `recovered-node-${i}-${Date.now()}`,
            // Critical Fix: Ensure position exists
            position: n.position || { x: 0, y: 0 },
            data: { ...n.data, label }, // Ensure label is in data
            type: n.type || 'futuristic'
        };
    });
};

const nodeTypes = {
    futuristic: FuturisticNode
};
const edgeTypes = {};



export interface MindMapEditorProps {
    initialData?: {
        id: string;
        topic: string;
        nodes: Node[];
        edges: Edge[];
        createdAt?: number;
        updatedAt?: number;
    };
    onClose?: () => void;
    isFullScreen?: boolean;
}

export function MindMapEditor({ initialData, onClose, isFullScreen = false }: MindMapEditorProps) {
    const [topic, setTopic] = useState(initialData?.topic || "");
    // Fix: Track the current map ID locally to prevent duplicate saves
    const [currentMapId, setCurrentMapId] = useState<string | undefined>(initialData?.id);
    const [loading, setLoading] = useState(false);
    const [showOpsMessage, setShowOpsMessage] = useState<string | null>(null);
    const navigate = useNavigate();

    // nodeTypes/edgeTypes defined outside component to prevent re-creation warning
    // const nodeTypes = useMemo(() => ({ futuristic: FuturisticNode }), []);
    // const edgeTypes = useMemo(() => ({}), []);

    // Initialize nodes with migration to futuristic type + Safety Sanitization
    const [nodes, setNodes, onNodesChange] = useNodesState(sanitizeNodes(initialData?.nodes || []));
    const [edges, setEdges, onEdgesChange] = useEdgesState(initialData?.edges || []);

    const { saveMindMap } = useAppStore();

    // Valid ReactFlow instance type
    const [rfInstance, setRfInstance] = useState<any | null>(null);

    // --- AI Event Listener for Export ---


    // --- Expansion Logic ---
    // --- Expansion Logic (Local Additive Mode) ---
    const handleNodeExpand = useCallback(async (nodeId: string, nodeLabel: string) => {
        // 1. Set Expanding State
        setNodes((nds) => nds.map((n) => {
            if (n.id === nodeId) {
                return { ...n, data: { ...n.data, isExpanding: true } };
            }
            return n;
        }));

        try {
            // Get Parent Node for positioning context
            // Use rfInstance to avoid stale closure issues with 'nodes' state
            const parentNode = rfInstance?.getNode(nodeId) || nodes.find(n => n.id === nodeId);

            if (!parentNode) {
                console.error("Parent node not found for expansion:", nodeId);
                // Reset loading state
                setNodes((nds) => nds.map((n) => {
                    if (n.id === nodeId) return { ...n, data: { ...n.data, isExpanding: false } };
                    return n;
                }));
                return;
            }

            // 2. Fetch Expansion Content
            const expansionData = await expandMindMapNode(topic, nodeLabel);

            if (!expansionData || !expansionData.nodes) {
                setNodes((nds) => nds.map((n) => {
                    if (n.id === nodeId) return { ...n, data: { ...n.data, isExpanding: false } };
                    return n;
                }));
                return;
            }

            const parentPos = parentNode.position;
            const parentAngle = parentNode.data.angle !== undefined ? parentNode.data.angle : Math.random() * Math.PI * 2;
            const currentLevel = parentNode.data.level || 0;
            const newLevel = currentLevel + 1;

            // 3. Local Layout Calculation (Dynamic Satellite/Fan)
            const childCount = expansionData.nodes.length;
            const nodeSpacing = 320; // Width + Gap to prevent mesh

            // Dynamic Radius Calculation directly related to content size
            // We want fixed arc-length separation between nodes.
            // ArcLength = Radius * Angle => Radius = ArcLength / Angle

            let startAngle = 0;
            let totalArc = 0;
            let radius = 400; // Minimum radius

            if (currentLevel === 0) {
                // Root: Full Circle
                totalArc = 2 * Math.PI;
                const requiredCircumference = childCount * nodeSpacing;
                radius = Math.max(450, requiredCircumference / totalArc);
                startAngle = 0;
            } else {
                // Leaf: Fan out ~144 degrees
                totalArc = Math.PI * 0.8;
                const requiredArc = childCount * nodeSpacing;

                // If we need more space, push radius further out
                radius = Math.max(450, requiredArc / totalArc);

                // Center the fan on the parent's angle
                startAngle = parentAngle - (totalArc / 2);
            }

            const angleStep = totalArc / (childCount > 0 ? childCount : 1); // Avoid div/0 although count > 0 checked effectively

            const newNodes: Node[] = expansionData.nodes.map((n: any, i: number) => {
                // Determine Angle
                // If Root, distribute evenly 0 to 2PI
                // If Child, distribute in fan centered on parentAngle
                let angle = 0;

                if (currentLevel === 0) {
                    angle = startAngle + (i * angleStep);
                } else {
                    // Start from the edge of the fan
                    angle = startAngle + (i * angleStep) + (angleStep / 2);
                }

                return {
                    id: `${nodeId}-${i}-${Date.now()}`,
                    data: {
                        label: n.label,
                        level: newLevel,
                        angle: angle, // Store for next generation
                        onExpand: () => handleNodeExpand(`${nodeId}-${i}-${Date.now()}`, n.label)
                    },
                    position: {
                        x: parentPos.x + Math.cos(angle) * radius,
                        y: parentPos.y + Math.sin(angle) * radius
                    },
                    type: 'futuristic',
                };
            });

            // 4. Process New Edges
            const idMap: Record<string, string> = {};
            expansionData.nodes.forEach((n: any, i: number) => {
                idMap[n.id] = `${nodeId}-${i}-${Date.now()}`;
            });

            const newEdges: Edge[] = expansionData.edges.map((e: any, i: number) => ({
                id: `e-${nodeId}-${i}-${Date.now()}`,
                source: e.source === 'root' ? nodeId : (idMap[e.source] || nodeId),
                target: idMap[e.target],
                animated: true,
                style: { stroke: '#cyan', strokeWidth: 2 },
            })).filter((e: Edge) => e.target);

            // 5. Append without Global Reset
            setNodes((currentNodes) => {
                const updatedBase = currentNodes.map((n) => {
                    if (n.id === nodeId) return { ...n, data: { ...n.data, isExpanding: false } };
                    return n;
                });
                return [...updatedBase, ...newNodes];
            });

            setEdges((currentEdges) => [...currentEdges, ...newEdges]);

            // Auto fit view - Optional, maybe just pan to new nodes?
            // fitView might technically zoom out too much if map gets huge.
            // But user liked "focus", so maybe let's fitView but gently?
            // "just the node to be expand" might imply minimal movement.
            // Let's NOT force fitView aggressively, or maybe just centering?
            // User said "not complete render", likely meaning don't shift my whole view.
            // Removing fitView call to avoid jarring jumps, OR just fitting to new bounds?
            // Let's keep it safe: no auto-zoom-out for now, let user control panning. 
            // Or maybe a gentle pan to the parent node? 
            // rfInstance.setCenter(parentPos.x, parentPos.y, { zoom: 1, duration: 800 }); -> Might be too aggressive reset.
            // Let's leave it manual for now as per "i dont need this" vibe.

        } catch (err) {
            console.error("Expansion failed", err);
            setNodes((nds) => nds.map((n) => {
                if (n.id === nodeId) return { ...n, data: { ...n.data, isExpanding: false } };
                return n;
            }));
        }
    }, [topic, nodes, setNodes, setEdges, rfInstance]);


    // --- Lesson Generation Link ---
    const handleNodeDoubleClick = useCallback((_event: React.MouseEvent, node: Node) => {
        // 1. Trace Lineage (Leaf -> Root)
        // DFS Backwards traversal on "undirected" edges (since we know parent->child, we look for sources)
        // Actually, our edges are source->target. So we look for edges where target === currentId

        const path: string[] = [node.data.label];
        let currentId = node.id;

        // Safety Break
        let iterations = 0;
        while (currentId !== 'root' && iterations < 100) {
            const parentEdge = edges.find(e => e.target === currentId);
            if (parentEdge) {
                const parentNode = nodes.find(n => n.id === parentEdge.source);
                if (parentNode) {
                    path.unshift(parentNode.data.label);
                    currentId = parentNode.id;
                } else {
                    break;
                }
            } else {
                break;
            }
            iterations++;
        }

        console.log("Generating Lesson for Path:", path);

        // 2. Navigate to Lesson View with Context
        navigate('/mindmap/lesson', {
            state: {
                mindMapContext: {
                    title: node.data.label,
                    topic: topic,
                    path: path,
                    fullContext: `Subject: ${topic}. Path: ${path.join(" -> ")}`
                }
            }
        });
    }, [edges, nodes, navigate, topic]);

    const generateMap = async () => {
        if (!topic.trim()) return;
        setLoading(true);
        try {
            const data = await generateMindMap(topic);
            console.log("🧠 Raw Mind Map Data from AI:", data); // Debug Log

            if (!data || !data.nodes) {
                console.error("❌ Invalid or empty data received from AI");
                throw new Error("Invalid structure from AI");
            }

            // First map raw data to React Flow structure
            const initialNodes: Node[] = data.nodes.map((n: any) => ({
                id: n.id,
                position: { x: 0, y: 0 },
                data: {
                    label: n.label || n.data?.label || 'Untitled',
                    onExpand: () => handleNodeExpand(n.id, n.label || n.data?.label)
                },
                type: "futuristic",
            }));

            const initialEdges: Edge[] = data.edges.map((e: any, i: number) => ({
                id: `e${i}`,
                source: e.source,
                target: e.target,
                animated: true,
                style: { stroke: '#fff', strokeWidth: 2 },
            }));

            // Then run through layout and sanitization
            const { nodes: layoutedNodes, edges: layoutedEdges } = getLayoutedElements(initialNodes, initialEdges);

            // Double check validation before setting state
            const validatedNodes = sanitizeNodes(layoutedNodes);

            setNodes(validatedNodes);
            setEdges(layoutedEdges);

            // --- Auto-Save Immediate ---
            // Save immediately after generation so it's not lost on refresh
            const newId = initialData?.id || currentMapId || `map-${Date.now()}`;
            if (!currentMapId) {
                setCurrentMapId(newId);
            }

            const newMap = {
                id: newId,
                topic: topic,
                nodes: layoutedNodes,
                edges: layoutedEdges,
                createdAt: Date.now()
            };
            saveMindMap(newMap);
            // Don't show "Saved" toast here to avoid clutter with "Generated", or do show it?
            // Let's just rely on the UI showing the result.
        } catch (error: any) {
            console.error("Failed to generate mind map", error);
            if (error.message.includes("OpenAI Blocked") || error.message.includes("Failed to fetch")) {
                setShowOpsMessage("Offline Mode: Generating example map (OpenAI Browser Blocked)");
            } else {
                setShowOpsMessage("Generation Failed: Showing example");
            }
        } finally {
            setLoading(false);
            // Clear message after 3 seconds
            setTimeout(() => setShowOpsMessage(null), 4000);
        }
    };

    // --- Auto-Save on Change (Debounced) ---
    useEffect(() => {
        if (!topic.trim() || nodes.length === 0) return;

        const timer = setTimeout(() => {
            // Use existing ID or generate one if strictly necessary (though generateMap should have set it)
            const mapId = currentMapId || initialData?.id || `map-${Date.now()}`;
            if (!currentMapId) setCurrentMapId(mapId);

            saveMindMap({
                id: mapId,
                topic: topic,
                nodes: nodes,
                edges: edges,
                createdAt: initialData?.id ? (initialData.createdAt || Date.now()) : Date.now(),
                updatedAt: Date.now()
            });
            // Optional: Discrete save indicator?
            // setShowOpsMessage("Changes saved");
            // setTimeout(() => setShowOpsMessage(null), 1000);
        }, 2000); // 2 second debounce

        return () => clearTimeout(timer);
    }, [nodes, edges, topic, saveMindMap, initialData?.id, currentMapId]);

    const handleSave = () => {
        if (!topic.trim() || nodes.length === 0) return;

        const mapId = currentMapId || initialData?.id || `map-${Date.now()}`;
        if (!currentMapId) setCurrentMapId(mapId);

        saveMindMap({
            id: mapId,
            topic: topic,
            nodes: nodes,
            edges: edges,
            createdAt: Date.now()
        });

        setShowOpsMessage("Mind Map Saved!");
        setTimeout(() => setShowOpsMessage(null), 2000);
    };

    const onDownload = useCallback(() => {
        if (!rfInstance) return;

        const flowElement = document.querySelector('.react-flow__viewport') as HTMLElement;

        if (!flowElement) return;

        toPng(flowElement, {
            backgroundColor: '#ffffff',
            width: 2000,
            height: 1500,
            style: {
                width: '2000px',
                height: '1500px',
                transform: 'scale(1)',
            }
        }).then((dataUrl) => {
            const a = document.createElement('a');
            a.setAttribute('download', `${topic.replace(/\s+/g, '-')}-mindmap.png`);
            a.setAttribute('href', dataUrl);
            a.click();
        });
    }, [rfInstance, topic]);

    // --- AI Event Listener for Export ---
    useEffect(() => {
        const handleExportEvent = () => {
            console.log("AI requested mind map export");
            onDownload();
        };

        window.addEventListener('TRIGGER_MINDMAP_EXPORT', handleExportEvent);
        return () => {
            window.removeEventListener('TRIGGER_MINDMAP_EXPORT', handleExportEvent);
        };
    }, [onDownload]);

    return (
        <div className="relative w-full h-full bg-[#060b26] overflow-hidden">
            {/* Background Orbs */}
            <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] bg-indigo-600/20 rounded-full blur-[120px] pointer-events-none mix-blend-screen z-0" />
            <div className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] bg-purple-600/10 rounded-full blur-[100px] pointer-events-none z-0" />
            {nodes.length === 0 && (
                <div 
                    className="absolute left-1/2 -translate-x-1/2 z-40 w-full max-w-xl px-4 pointer-events-none"
                    style={{ top: 'calc(1.5rem + var(--safe-area-inset-top))' }}
                >
                    <div className="flex items-center gap-2 pointer-events-auto bg-slate-900/80 backdrop-blur-md border border-slate-800 p-2 rounded-full shadow-lg transition-all focus-within:ring-2 focus-within:ring-indigo-500/20 focus-within:scale-[1.02]">
                        <div className="pl-3 pr-2 text-indigo-500">
                            <Brain className="h-5 w-5" />
                        </div>
                        <Input
                            placeholder="What needs visualizing? (e.g. Quantum Physics)"
                            value={topic}
                            onChange={(e) => setTopic(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && generateMap()}
                            className="flex-1 border-0 bg-transparent focus-visible:ring-0 h-9 text-base shadow-none placeholder:text-slate-500 text-slate-200"
                        />
                        <Button
                            onClick={generateMap}
                            disabled={loading || !topic.trim()}
                            size="sm"
                            className="rounded-full px-6 bg-indigo-600 hover:bg-indigo-700 text-white font-medium transition-all"
                        >
                            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Generate"}
                        </Button>
                    </div>
                </div>
            )}

            {/* Offline/Error Notification */}
            {showOpsMessage && (
                <div className="absolute top-24 left-1/2 -translate-x-1/2 z-50 animate-in fade-in slide-in-from-top-2 pointer-events-none">
                    <div className="flex items-center gap-2 px-4 py-2 bg-amber-100 dark:bg-indigo-900/50 border border-amber-200 dark:border-indigo-800 text-amber-800 dark:text-indigo-200 rounded-full text-sm font-medium shadow-sm">
                        <AlertTriangle className="h-4 w-4" />
                        <span>{showOpsMessage}</span>
                    </div>
                </div>
            )}


            {/* 2. Floating Actions (Top Right) */}
            <div 
                className="absolute z-40 flex items-center gap-2 right-6"
                style={{ top: 'calc(1.5rem + var(--safe-area-inset-top))' }}
            >
                {nodes.length > 0 && (
                    <>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleSave}
                            className="bg-black/50 backdrop-blur-md border-slate-800 hover:bg-slate-900 text-slate-200 rounded-full"
                        >
                            <Save className="mr-2 h-4 w-4" /> Save
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={onDownload}
                            className="bg-black/50 backdrop-blur-md border-slate-800 hover:bg-slate-900 text-slate-200 rounded-full"
                        >
                            <Download className="mr-2 h-4 w-4" /> Export
                        </Button>
                    </>
                )}
                {onClose && (
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={onClose}
                        className="rounded-full bg-white/10 hover:bg-white/20 text-slate-400"
                    >
                        <X className="h-5 w-5" />
                    </Button>
                )}
            </div>

            {/* 3. Main Canvas */}
            <div className="flex-1 h-full w-full bg-[#020617] relative">
                <ReactFlowProvider>
                    <ReactFlow
                        nodes={nodes}
                        edges={edges}
                        onNodesChange={onNodesChange}
                        onEdgesChange={onEdgesChange}
                        onNodeDoubleClick={handleNodeDoubleClick}
                        onInit={setRfInstance}
                        nodeTypes={nodeTypes}
                        edgeTypes={edgeTypes}
                        fitView
                        attributionPosition="bottom-right"
                        className="bg-transparent"
                    >
                        <Controls position="bottom-right" className="m-4 bg-slate-900 border-slate-800 shadow-sm rounded-lg overflow-hidden [&>button]:!bg-slate-900 [&>button]:!fill-white [&>button]:!text-white [&>button]:!border-slate-800 hover:[&>button]:!bg-slate-800" />
                        <Background color="#94a3b8" gap={20} size={1} className="opacity-[0.1]" />

                        {/* Empty State Overlay */}
                        {nodes.length === 0 && !loading && (
                            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none select-none">
                                <div className="relative">
                                    <div className="absolute inset-0 bg-indigo-500/20 blur-3xl rounded-full" />
                                    <Brain className="h-24 w-24 text-slate-200 dark:text-slate-800 relative z-10" />
                                </div>
                                <h3 className="mt-8 text-2xl font-bold text-slate-300 dark:text-slate-700">Mind Map AI</h3>
                                <p className="text-slate-400 dark:text-slate-600 mt-2 max-w-xs text-center">
                                    Start by entering a topic above to generate a visual learning map.
                                </p>
                            </div>
                        )}
                    </ReactFlow>
                </ReactFlowProvider>
            </div>
        </div>
    );
}

export function MindMapGenerator() {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                <div className="relative overflow-hidden rounded-2xl p-6 h-full min-h-[180px] flex flex-col justify-between transition-all duration-300 group hover:-translate-y-1 hover:shadow-lg cursor-pointer bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-slate-900 dark:to-slate-800 border border-indigo-100 dark:border-slate-800">
                    {/* Background Decor */}
                    <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity">
                        <Brain className="w-24 h-24 text-indigo-500 rotate-12" />
                    </div>

                    <div className="relative z-10">
                        <div className="flex items-center gap-2 mb-2">
                            <div className="p-1.5 rounded-md bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                                <Brain className="h-4 w-4" />
                            </div>
                            <h3 className="font-bold text-slate-800 dark:text-slate-100">Mind Map AI</h3>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 line-clamp-2">
                            Visualize any concept instantly with AI-generated diagrams.
                        </p>
                    </div>

                    <div className="relative z-10 flex justify-end mt-auto">
                        <Button
                            variant="ghost"
                            className="bg-indigo-500 hover:bg-indigo-600 text-white shadow-sm h-10 w-10 rounded-lg p-0"
                        >
                            <Loader2 className="h-5 w-5 animate-spin hidden" /> {/* Hidden loader placeholder */}
                            <span className="sr-only">Open</span>
                            <Brain className="h-5 w-5" />
                        </Button>
                    </div>
                </div>
            </DialogTrigger>
            <DialogContent className="max-w-[95vw] w-full h-[90vh] p-0 gap-0 bg-slate-50 dark:bg-slate-950 sm:rounded-2xl overflow-hidden border-none shadow-2xl">
                <DialogTitle className="sr-only">Mind Map Generator</DialogTitle>
                <DialogDescription className="sr-only">Topic input and visualization area</DialogDescription>

                <MindMapEditor onClose={() => setIsOpen(false)} />

            </DialogContent>
        </Dialog >
    );
}
