import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { AlertCircle } from 'lucide-react';

export default function ExamReadyDashboard() {
    const { examId } = useParams();
    const navigate = useNavigate();

    return (
        <div className="min-h-screen bg-slate-950 p-6 flex flex-col items-center justify-center text-center">
            <h1 className="text-2xl font-bold text-white mb-4">Daily Preparation Dashboard</h1>
            <p className="text-slate-400 mb-6">Your daily tasks for {examId} are being prepared.</p>
            <Button onClick={() => navigate('/lesson/view')}>
                Start Today's Lesson
            </Button>
        </div>
    );
}
