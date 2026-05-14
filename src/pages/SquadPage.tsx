
import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useCommunityStore } from '@/store/useCommunityStore';
import { GroupChatView } from '@/components/community/GroupChatView';

export default function SquadPage() {
    const { groupId } = useParams();
    const { setActiveGroup, groups, projects } = useCommunityStore();

    useEffect(() => {
        if (groupId) {
            setActiveGroup(groupId);
        }
        return () => {
            setActiveGroup(null);
        }
    }, [groupId, setActiveGroup]);

    if (!groupId) return null;

    return (
        <div 
            className="h-[100dvh] w-full flex flex-col overflow-hidden"
            style={{ 
                paddingTop: 'var(--safe-area-inset-top)',
                paddingBottom: 'var(--safe-area-inset-bottom)'
            }}
        >
            <GroupChatView />
        </div>
    );
}
