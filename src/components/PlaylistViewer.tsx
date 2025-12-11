import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Play, CheckCircle2, Clock, TrendingUp, Share2 } from 'lucide-react';
import type { LearningPlaylist } from '@/types';
import { useAppStore } from '@/store/useAppStore';
import { calculateProgress, getTimeRemaining, getNextVideo } from '@/lib/playlist-generator-service';

interface PlaylistViewerProps {
    playlist: LearningPlaylist;
    onVideoSelect?: (videoId: string) => void;
}

export function PlaylistViewer({ playlist, onVideoSelect }: PlaylistViewerProps) {
    const { updatePlaylistProgress } = useAppStore();
    const [selectedVideo, setSelectedVideo] = useState<string | null>(null);

    const progress = calculateProgress(playlist);
    const timeRemaining = getTimeRemaining(playlist);
    const nextVideo = getNextVideo(playlist);

    const handleVideoClick = (videoId: string) => {
        setSelectedVideo(videoId);
        onVideoSelect?.(videoId);
    };

    const handleMarkComplete = (videoId: string) => {
        updatePlaylistProgress(playlist.id, videoId, true);
    };

    const getDifficultyColor = (difficulty: string) => {
        switch (difficulty) {
            case 'beginner': return 'bg-green-500/20 text-green-500 border-green-500/50';
            case 'intermediate': return 'bg-yellow-500/20 text-yellow-500 border-yellow-500/50';
            case 'advanced': return 'bg-red-500/20 text-red-500 border-red-500/50';
            default: return 'bg-gray-500/20 text-gray-500 border-gray-500/50';
        }
    };

    const handleShare = () => {
        const playlistData = JSON.stringify(playlist, null, 2);
        const blob = new Blob([playlistData], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${playlist.topic.replace(/\s+/g, '-')}-playlist.json`;
        a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <Card className="w-full">
            <CardHeader>
                <div className="flex items-start justify-between">
                    <div className="flex-1">
                        <CardTitle className="text-2xl">{playlist.topic}</CardTitle>
                        <CardDescription className="mt-2">
                            {playlist.videos.length} videos • {playlist.totalDuration} minutes total
                        </CardDescription>
                    </div>
                    <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={handleShare}>
                            <Share2 className="w-4 h-4 mr-2" />
                            Share
                        </Button>
                        <Badge className={getDifficultyColor(playlist.difficulty)}>
                            {playlist.difficulty}
                        </Badge>
                    </div>
                </div>

                {/* Progress Overview */}
                <div className="mt-4 space-y-2">
                    <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Overall Progress</span>
                        <span className="font-medium">{progress}%</span>
                    </div>
                    <Progress value={progress} className="h-2" />
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                            <CheckCircle2 className="w-4 h-4" />
                            <span>{playlist.completedVideos} / {playlist.videos.length} completed</span>
                        </div>
                        <div className="flex items-center gap-1">
                            <Clock className="w-4 h-4" />
                            <span>{timeRemaining} min remaining</span>
                        </div>
                    </div>
                </div>
            </CardHeader>

            <CardContent className="space-y-3">
                {/* Next Video Suggestion */}
                {nextVideo && (
                    <Card className="bg-primary/5 border-primary/20">
                        <CardContent className="p-4">
                            <div className="flex items-center gap-2 mb-2">
                                <TrendingUp className="w-4 h-4 text-primary" />
                                <span className="text-sm font-medium">Continue Learning</span>
                            </div>
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="font-medium">{nextVideo.title}</p>
                                    <p className="text-sm text-muted-foreground">{nextVideo.duration} minutes</p>
                                </div>
                                <Button size="sm" onClick={() => handleVideoClick(nextVideo.videoId)}>
                                    <Play className="w-4 h-4 mr-2" />
                                    Start
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                )}

                {/* Video List */}
                <div className="space-y-2">
                    {playlist.videos.map((video, index) => (
                        <Card
                            key={video.videoId}
                            className={`cursor-pointer transition-all ${selectedVideo === video.videoId ? 'ring-2 ring-primary' : ''
                                } ${video.isCompleted ? 'bg-muted/50' : ''}`}
                            onClick={() => handleVideoClick(video.videoId)}
                        >
                            <CardContent className="p-4">
                                <div className="flex items-start gap-3">
                                    {/* Order Number */}
                                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-medium">
                                        {index + 1}
                                    </div>

                                    {/* Video Info */}
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="flex-1">
                                                <h4 className="font-medium line-clamp-2">{video.title}</h4>
                                                <div className="flex items-center gap-2 mt-1">
                                                    <Badge variant="outline" className={`text-xs ${getDifficultyColor(video.difficulty)}`}>
                                                        {video.difficulty}
                                                    </Badge>
                                                    <span className="text-xs text-muted-foreground">{video.duration} min</span>
                                                </div>
                                            </div>

                                            {/* Status */}
                                            <div className="flex items-center gap-2">
                                                {video.isCompleted ? (
                                                    <CheckCircle2 className="w-5 h-5 text-green-500" />
                                                ) : (
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleMarkComplete(video.videoId);
                                                        }}
                                                    >
                                                        Mark Complete
                                                    </Button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
}
