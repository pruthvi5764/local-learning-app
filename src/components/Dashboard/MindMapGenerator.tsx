import { useState, useCallback } from "react";
import ReactFlow, {
    useNodesState,
    useEdgesState,
    Controls,
    Background,
    ReactFlowProvider,
    Position,
} from "reactflow";
import type { Node, Edge } from "reactflow";
import "reactflow/dist/style.css";
import dagre from "dagre";
import { toPng } from "html-to-image";
import { Download, Brain, Loader2, X, AlertTriangle } from "lucide-react";

import {
    Dialog,
    DialogContent,
    DialogTitle,
    DialogDescription,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { generateMindMap } from "@/lib/ai-service";

// --- Graph Layout Helper ---
const dagreGraph = new dagre.graphlib.Graph();
dagreGraph.setDefaultEdgeLabel(() => ({}));

const nodeWidth = 172;
const nodeHeight = 36;

const getLayoutedElements = (nodes: Node[], edges: Edge[]) => {
    dagreGraph.setGraph({ rankdir: "TB" });

    nodes.forEach((node) => {
        dagreGraph.setNode(node.id, { width: nodeWidth, height: nodeHeight });
    });

    edges.forEach((edge) => {
        dagreGraph.setEdge(edge.source, edge.target);
    });

    dagre.layout(dagreGraph);

    nodes.forEach((node) => {
        const nodeWithPosition = dagreGraph.node(node.id);
        node.targetPosition = Position.Top;
        node.sourcePosition = Position.Bottom;

        // We are shifting the dagre node position (anchor=center center) to the top left
        // so it matches the React Flow node anchor point (top left).
        node.position = {
            x: nodeWithPosition.x - nodeWidth / 2,
            y: nodeWithPosition.y - nodeHeight / 2,
        };
    });

    return { nodes, edges };
};

const nodeTypes = {};
const edgeTypes = {};

export function MindMapGenerator() {
    const [topic, setTopic] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const [showOpsMessage, setShowOpsMessage] = useState<string | null>(null);
    const [nodes, setNodes, onNodesChange] = useNodesState([]);
    const [edges, setEdges, onEdgesChange] = useEdgesState([]);

    // Valid ReactFlow instance type
    const [rfInstance, setRfInstance] = useState<any | null>(null);

    const generateMap = async () => {
        if (!topic.trim()) return;
        setIsLoading(true);
        try {
            const data = await generateMindMap(topic);
            const { nodes: layoutedNodes, edges: layoutedEdges } = getLayoutedElements(
                data.nodes,
                data.edges
            );
            setNodes(layoutedNodes);
            setEdges(layoutedEdges);
        } catch (error: any) {
            console.error("Failed to generate mind map", error);
            if (error.message.includes("OpenAI Blocked") || error.message.includes("Failed to fetch")) {
                setShowOpsMessage("Offline Mode: Generating example map (OpenAI Browser Blocked)");
            } else {
                setShowOpsMessage("Generation Failed: Showing example");
            }
        } finally {
            setIsLoading(false);
            // Clear message after 3 seconds
            setTimeout(() => setShowOpsMessage(null), 4000);
        }
    };

    const onDownload = useCallback(() => {
        if (!rfInstance) return;

        // We use the reference to the .react-flow__viewport element
        // But html-to-image works best on a standard DOM node. 
        // We can select it via class or if we had a ref to the wrapper.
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

                {/* 1. Floating Toolbar (Top Center) */}
                <div className="absolute top-6 left-1/2 -translate-x-1/2 z-50 w-full max-w-xl px-4 pointer-events-none">
                    <div className="flex items-center gap-2 pointer-events-auto bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border border-slate-200 dark:border-slate-800 p-2 rounded-full shadow-lg transition-all focus-within:ring-2 focus-within:ring-indigo-500/20 focus-within:scale-[1.02]">
                        <div className="pl-3 pr-2 text-indigo-500">
                            <Brain className="h-5 w-5" />
                        </div>
                        <Input
                            placeholder="What do you want to verify? (e.g. Photosynthesis)"
                            value={topic}
                            onChange={(e) => setTopic(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && generateMap()}
                            className="flex-1 border-0 bg-transparent focus-visible:ring-0 h-9 text-base shadow-none placeholder:text-slate-400"
                        />
                        <Button
                            onClick={generateMap}
                            disabled={isLoading || !topic.trim()}
                            size="sm"
                            className="rounded-full px-6 bg-indigo-600 hover:bg-indigo-700 text-white font-medium transition-all"
                        >
                            {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Generate"}
                        </Button>
                    </div>
                </div>

                {/* Offline/Error Notification */}
                {showOpsMessage && (
                    <div className="absolute top-20 left-1/2 -translate-x-1/2 z-50 animate-in fade-in slide-in-from-top-2">
                        <div className="flex items-center gap-2 px-4 py-2 bg-amber-100 dark:bg-amber-900/50 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 rounded-full text-sm font-medium shadow-sm">
                            <AlertTriangle className="h-4 w-4" />
                            <span>{showOpsMessage}</span>
                        </div>
                    </div>
                )}


                {/* 2. Floating Actions (Top Right) */}
                <div className="absolute top-6 right-6 z-50 flex items-center gap-2">
                    {nodes.length > 0 && (
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={onDownload}
                            className="bg-white/80 dark:bg-black/50 backdrop-blur-md border-slate-200 dark:border-slate-800 hover:bg-white dark:hover:bg-slate-900 rounded-full"
                        >
                            <Download className="mr-2 h-4 w-4" /> Export
                        </Button>
                    )}
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setIsOpen(false)}
                        className="rounded-full bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/20 text-slate-500 dark:text-slate-400"
                    >
                        <X className="h-5 w-5" />
                    </Button>
                </div>

                {/* 3. Main Canvas */}
                <div className="flex-1 h-full w-full bg-slate-50 dark:bg-slate-950 relative">
                    <ReactFlowProvider>
                        <ReactFlow
                            nodes={nodes}
                            edges={edges}
                            onNodesChange={onNodesChange}
                            onEdgesChange={onEdgesChange}
                            onInit={setRfInstance}
                            nodeTypes={nodeTypes}
                            edgeTypes={edgeTypes}
                            fitView
                            attributionPosition="bottom-right"
                            className="bg-slate-50 dark:bg-slate-950"
                        >
                            <Controls position="bottom-right" className="m-4 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm rounded-lg overflow-hidden" />
                            <Background color="#94a3b8" gap={20} size={1} className="opacity-[0.15]" />

                            {/* Empty State Overlay */}
                            {nodes.length === 0 && !isLoading && (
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
            </DialogContent>
        </Dialog >
    );
}
