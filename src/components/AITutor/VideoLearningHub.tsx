// Video Learning Hub Component
// Smart video recommendations and interactive watching

import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
    Play,
    Search,
    Star,
    Clock,
    BookOpen,
    CheckCircle,
    MessageSquare
} from 'lucide-react';
import {
    recommendVideos,
    analyzeVideo,
    extractVideoId,
    getEmbedUrl,
    type VideoRecommendation,
    type VideoAnalysis
} from '@/lib/video-service';

interface VideoLearningHubProps {
    topic?: string;
    studentLevel?: 'zero' | 'basic' | 'beginner' | 'intermediate' | 'advanced';
}

export function VideoLearningHub({ topic: initialTopic, studentLevel = 'intermediate' }: VideoLearningHubProps) {
    const [topic, setTopic] = useState(initialTopic || '');
    const [isSearching, setIsSearching] = useState(false);
    const [videos, setVideos] = useState<VideoRecommendation[]>([]);
    const [selectedVideo, setSelectedVideo] = useState<VideoRecommendation | null>(null);
    const [videoAnalysis, setVideoAnalysis] = useState<VideoAnalysis | null>(null);
    const [isAnalyzing, setIsAnalyzing] = useState(false);

    useEffect(() => {
        if (initialTopic) {
            handleSearch();
        }
    }, [initialTopic]);

    const handleSearch = async () => {
        if (!topic.trim()) return;

        setIsSearching(true);
        try {
            const recommendations = await recommendVideos(topic, studentLevel, 6);
            setVideos(recommendations);
        } catch (error) {
            console.error('Video search failed:', error);
        } finally {
            setIsSearching(false);
        }
    };

    const handleVideoSelect = async (video: VideoRecommendation) => {
        setSelectedVideo(video);
        setIsAnalyzing(true);

        try {
            const analysis = await analyzeVideo(video.title, video.description);
            setVideoAnalysis(analysis);
        } catch (error) {
            console.error('Video analysis failed:', error);
        } finally {
            setIsAnalyzing(false);
        }
    };

    const getDifficultyColor = (difficulty: string) => {
        switch (difficulty) {
            case 'beginner': return 'bg-green-500/20 text-green-300';
            case 'intermediate': return 'bg-yellow-500/20 text-yellow-300';
            case 'advanced': return 'bg-red-500/20 text-red-300';
            default: return 'bg-slate-500/20 text-slate-300';
        }
    };

    return (
        <div className="space-y-6">
            {/* Search Header */}
            <Card className="bg-slate-900 border-slate-700 p-6">
                <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 rounded-lg bg-red-500/20">
                        <Play className="h-6 w-6 text-red-400" />
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold text-white">Video Learning Hub</h2>
                        <p className="text-sm text-slate-400">Find the best educational videos for any topic</p>
                    </div>
                </div>

                <div className="flex gap-2">
                    <Input
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                        placeholder="Search for any topic... (e.g., 'Photosynthesis', 'Quadratic Equations')"
                        className="flex-1 bg-slate-800 border-slate-600 text-white"
                    />
                    <Button onClick={handleSearch} disabled={isSearching}>
                        {isSearching ? (
                            <>
                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                                Searching...
                            </>
                        ) : (
                            <>
                                <Search className="h-4 w-4 mr-2" />
                                Search
                            </>
                        )}
                    </Button>
                </div>
            </Card>

            {/* Video Grid */}
            {!selectedVideo && videos.length > 0 && (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {videos.map((video) => (
                        <Card
                            key={video.id}
                            className="bg-slate-900 border-slate-700 hover:border-blue-500 transition-all cursor-pointer overflow-hidden"
                            onClick={() => handleVideoSelect(video)}
                        >
                            <div className="relative">
                                <img
                                    src={video.thumbnail}
                                    alt={video.title}
                                    className="w-full h-48 object-cover"
                                    onError={(e) => {
                                        e.currentTarget.src = 'https://via.placeholder.com/640x360?text=Video+Thumbnail';
                                    }}
                                />
                                <div className="absolute bottom-2 right-2 bg-black/80 px-2 py-1 rounded text-xs text-white">
                                    {video.duration}
                                </div>
                            </div>

                            <div className="p-4">
                                <h3 className="font-semibold text-white mb-2 line-clamp-2">
                                    {video.title}
                                </h3>
                                <p className="text-sm text-slate-400 mb-3 line-clamp-2">
                                    {video.description}
                                </p>

                                <div className="flex items-center justify-between mb-3">
                                    <span className="text-xs text-slate-500">{video.channel}</span>
                                    <div className="flex items-center gap-1">
                                        <Star className="h-3 w-3 text-yellow-400" />
                                        <span className="text-xs text-slate-400">{video.relevanceScore}%</span>
                                    </div>
                                </div>

                                <div className="flex flex-wrap gap-2">
                                    <Badge className={getDifficultyColor(video.difficulty)}>
                                        {video.difficulty}
                                    </Badge>
                                    {video.topics.slice(0, 2).map((t, idx) => (
                                        <Badge key={idx} variant="outline" className="text-xs">
                                            {t}
                                        </Badge>
                                    ))}
                                </div>
                            </div>
                        </Card>
                    ))}
                </div>
            )}

            {/* Video Player & Analysis */}
            {selectedVideo && (
                <div className="grid lg:grid-cols-3 gap-6">
                    {/* Video Player */}
                    <div className="lg:col-span-2 space-y-4">
                        <Card className="bg-slate-900 border-slate-700 overflow-hidden">
                            <div className="aspect-video bg-black">
                                <iframe
                                    src={selectedVideo.url}
                                    title={selectedVideo.title}
                                    className="w-full h-full"
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                    allowFullScreen
                                />
                            </div>

                            <div className="p-4">
                                <h2 className="text-xl font-bold text-white mb-2">
                                    {selectedVideo.title}
                                </h2>
                                <div className="flex items-center gap-4 text-sm text-slate-400 mb-3">
                                    <span>{selectedVideo.channel}</span>
                                    <span className="flex items-center gap-1">
                                        <Clock className="h-4 w-4" />
                                        {selectedVideo.duration}
                                    </span>
                                </div>
                                <p className="text-slate-300">{selectedVideo.description}</p>
                            </div>
                        </Card>

                        <Button
                            variant="outline"
                            onClick={() => setSelectedVideo(null)}
                            className="w-full"
                        >
                            ← Back to Search Results
                        </Button>
                    </div>

                    {/* Analysis Panel */}
                    <div className="space-y-4">
                        {isAnalyzing ? (
                            <Card className="bg-slate-900 border-slate-700 p-6 text-center">
                                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-400 mx-auto mb-4" />
                                <p className="text-slate-400">Analyzing video...</p>
                            </Card>
                        ) : videoAnalysis ? (
                            <>
                                <Card className="bg-slate-900 border-slate-700 p-4">
                                    <h3 className="font-semibold text-white mb-3 flex items-center gap-2">
                                        <BookOpen className="h-5 w-5 text-blue-400" />
                                        Key Points
                                    </h3>
                                    <ul className="space-y-2">
                                        {videoAnalysis.keyPoints.map((point, idx) => (
                                            <li key={idx} className="flex items-start gap-2 text-sm text-slate-300">
                                                <CheckCircle className="h-4 w-4 text-green-400 shrink-0 mt-0.5" />
                                                <span>{point}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </Card>

                                <Card className="bg-slate-900 border-slate-700 p-4">
                                    <h3 className="font-semibold text-white mb-3">Timestamps</h3>
                                    <div className="space-y-2">
                                        {videoAnalysis.timestamps.map((ts, idx) => (
                                            <button
                                                key={idx}
                                                className="w-full text-left p-2 rounded hover:bg-slate-800 transition-colors"
                                            >
                                                <div className="flex items-center gap-2">
                                                    <span className="text-blue-400 font-mono text-sm">{ts.time}</span>
                                                    <span className="text-slate-300 text-sm">{ts.topic}</span>
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                </Card>

                                <Card className="bg-slate-900 border-slate-700 p-4">
                                    <h3 className="font-semibold text-white mb-3">Summary</h3>
                                    <p className="text-sm text-slate-300">{videoAnalysis.summary}</p>
                                </Card>

                                <Card className="bg-slate-900 border-slate-700 p-4">
                                    <h3 className="font-semibold text-white mb-3">Related Topics</h3>
                                    <div className="flex flex-wrap gap-2">
                                        {videoAnalysis.relatedTopics.map((topic, idx) => (
                                            <Badge key={idx} variant="outline">
                                                {topic}
                                            </Badge>
                                        ))}
                                    </div>
                                </Card>
                            </>
                        ) : null}
                    </div>
                </div>
            )}

            {/* Empty State */}
            {videos.length === 0 && !isSearching && (
                <Card className="bg-slate-900 border-slate-700 p-12 text-center">
                    <Play className="h-16 w-16 text-slate-600 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-white mb-2">
                        Search for Educational Videos
                    </h3>
                    <p className="text-slate-400 mb-6">
                        Enter a topic above to find the best learning videos curated just for you
                    </p>
                    <div className="flex flex-wrap gap-2 justify-center">
                        {['Physics', 'Chemistry', 'Mathematics', 'Biology'].map((t) => (
                            <Button
                                key={t}
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                    setTopic(t);
                                    setTimeout(handleSearch, 100);
                                }}
                            >
                                {t}
                            </Button>
                        ))}
                    </div>
                </Card>
            )}
        </div>
    );
}
