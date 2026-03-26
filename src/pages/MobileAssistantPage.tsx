
import { VortexChat } from "@/components/VortexChat";
import { useNavigate } from "react-router-dom";

export default function MobileAssistantPage() {
    const navigate = useNavigate();

    return (
        <div className="fixed inset-0 z-50 bg-black flex flex-col">
            <VortexChat
                isMobile={true}
                onClose={() => navigate(-1)}
            />
        </div>
    );
}
