import { useParams, useNavigate } from "react-router-dom";
import { MindMapEditor } from "@/components/Dashboard/MindMapGenerator";
import { useAppStore } from "@/store/useAppStore";
import { SEO } from "@/components/SEO";

export default function MindMapEditorPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { mindMaps } = useAppStore();

    const existingMap = id && mindMaps[id] ? mindMaps[id] : undefined;

    return (
        <div className="h-screen w-screen bg-[#060b26] relative flex flex-col overflow-hidden">
            <SEO title={existingMap ? `Edit: ${existingMap.topic}` : "New Mind Map"} />

            {/* Header / Nav Overlay - Removed per user request */}

            {/* Main Editor Area */}
            <div className="flex-1 h-full w-full">
                <MindMapEditor
                    key={id} // Force re-mount when ID changes to load new initialData
                    initialData={existingMap}
                    onClose={() => navigate("/mindmap")}
                    isFullScreen={true}
                // We might need to adjust the editor to not show the "Close" button internally 
                // since we have an external back button, but keeps it consistent.
                />
            </div>
            {/* Visual Debugger for User - Removed after fix */}
        </div>
    );
}
