import { 
    QuickNoteButton, 
    MindMapButton, 
    AIPartnerButton, 
    QuickLessonButton,
    AICompanionButton
} from '@/components/DashboardWidgets';

export function QuickActionGrid() {
    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 px-0">
            <AIPartnerButton />
            <AICompanionButton />
            <QuickLessonButton />
            <MindMapButton />
            <QuickNoteButton />
        </div>
    );
}
