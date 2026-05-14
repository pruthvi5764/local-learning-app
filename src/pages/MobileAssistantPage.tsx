import { AICompanionChat } from "@/components/AITutor/AICompanionChat";
import { useNavigate } from "react-router-dom";

export default function MobileAssistantPage() {
    const navigate = useNavigate();

    return (
        <div className="fixed inset-0 z-50 bg-black flex flex-col">
            <AICompanionChat
                onClose={() => navigate(-1)}
            />
        </div>
    );
}
