// Gamification Dashboard Component
// Display achievements, streaks, and progress

import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import {
    Trophy,
    Flame,
    Star,
    Award,
    TrendingUp,
    Target,
    Zap
} from 'lucide-react';
import { useGamificationStore, type Achievement } from '@/lib/gamification-service';

export function GamificationDashboard() {
    const { stats } = useGamificationStore();

    const getRarityColor = (rarity: Achievement['rarity']) => {
        switch (rarity) {
            case 'common': return 'bg-gray-500/20 text-gray-300 border-gray-500';
            case 'rare': return 'bg-blue-500/20 text-blue-300 border-blue-500';
            case 'epic': return 'bg-purple-500/20 text-purple-300 border-purple-500';
            case 'legendary': return 'bg-yellow-500/20 text-yellow-300 border-yellow-500';
        }
    };

    const levelProgress = (stats.experiencePoints / stats.experienceToNextLevel) * 100;

    return (
        <div className="space-y-6">
            {/* Header Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card className="bg-gradient-to-br from-blue-900/50 to-purple-900/50 border-blue-700 p-4">
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-blue-500/20">
                            <Trophy className="h-6 w-6 text-blue-400" />
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-white">Lvl {stats.level}</p>
                            <p className="text-xs text-blue-200">{stats.rank}</p>
                        </div>
                    </div>
                </Card>

                <Card className="bg-gradient-to-br from-orange-900/50 to-red-900/50 border-orange-700 p-4">
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-orange-500/20">
                            <Flame className="h-6 w-6 text-orange-400" />
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-white">{stats.streaks.daily.current}</p>
                            <p className="text-xs text-orange-200">Day Streak</p>
                        </div>
                    </div>
                </Card>

                <Card className="bg-gradient-to-br from-green-900/50 to-emerald-900/50 border-green-700 p-4">
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-green-500/20">
                            <Star className="h-6 w-6 text-green-400" />
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-white">{stats.totalPoints}</p>
                            <p className="text-xs text-green-200">Total Points</p>
                        </div>
                    </div>
                </Card>

                <Card className="bg-gradient-to-br from-purple-900/50 to-pink-900/50 border-purple-700 p-4">
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-purple-500/20">
                            <Award className="h-6 w-6 text-purple-400" />
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-white">
                                {stats.achievements.filter(a => a.unlocked).length}
                            </p>
                            <p className="text-xs text-purple-200">Achievements</p>
                        </div>
                    </div>
                </Card>
            </div>

            {/* Level Progress */}
            <Card className="bg-slate-900 border-slate-700 p-6">
                <div className="flex items-center justify-between mb-3">
                    <div>
                        <h3 className="text-lg font-semibold text-white">Level Progress</h3>
                        <p className="text-sm text-slate-400">
                            {stats.experiencePoints} / {stats.experienceToNextLevel} XP
                        </p>
                    </div>
                    <div className="text-right">
                        <p className="text-sm text-slate-400">Next Level</p>
                        <p className="text-xl font-bold text-white">{stats.level + 1}</p>
                    </div>
                </div>
                <Progress value={levelProgress} className="h-3" />
            </Card>

            {/* Streaks */}
            <Card className="bg-slate-900 border-slate-700 p-6">
                <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                    <Flame className="h-5 w-5 text-orange-400" />
                    Streaks
                </h3>
                <div className="grid md:grid-cols-2 gap-4">
                    <div className="bg-slate-800 rounded-lg p-4">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-sm text-slate-400">Daily Streak</span>
                            <Flame className="h-5 w-5 text-orange-400" />
                        </div>
                        <p className="text-3xl font-bold text-white mb-1">
                            {stats.streaks.daily.current} days
                        </p>
                        <p className="text-xs text-slate-400">
                            Longest: {stats.streaks.daily.longest} days
                        </p>
                    </div>

                    <div className="bg-slate-800 rounded-lg p-4">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-sm text-slate-400">Weekly Streak</span>
                            <TrendingUp className="h-5 w-5 text-blue-400" />
                        </div>
                        <p className="text-3xl font-bold text-white mb-1">
                            {stats.streaks.weekly.current} weeks
                        </p>
                        <p className="text-xs text-slate-400">
                            Longest: {stats.streaks.weekly.longest} weeks
                        </p>
                    </div>
                </div>
            </Card>

            {/* Achievements */}
            <Card className="bg-slate-900 border-slate-700 p-6">
                <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                    <Trophy className="h-5 w-5 text-yellow-400" />
                    Achievements
                </h3>

                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {stats.achievements.map((achievement) => (
                        <div
                            key={achievement.id}
                            className={`relative rounded-lg p-4 border-2 transition-all ${achievement.unlocked
                                    ? getRarityColor(achievement.rarity)
                                    : 'bg-slate-800/50 border-slate-700 opacity-50'
                                }`}
                        >
                            {achievement.unlocked && (
                                <div className="absolute top-2 right-2">
                                    <Badge variant="outline" className="text-xs">
                                        {achievement.rarity}
                                    </Badge>
                                </div>
                            )}

                            <div className="text-4xl mb-2">{achievement.icon}</div>
                            <h4 className="font-semibold text-white mb-1">
                                {achievement.title}
                            </h4>
                            <p className="text-xs text-slate-400 mb-3">
                                {achievement.description}
                            </p>

                            {!achievement.unlocked && (
                                <div className="space-y-1">
                                    <div className="flex justify-between text-xs text-slate-400">
                                        <span>Progress</span>
                                        <span>{achievement.progress} / {achievement.requirement}</span>
                                    </div>
                                    <Progress
                                        value={(achievement.progress / achievement.requirement) * 100}
                                        className="h-2"
                                    />
                                </div>
                            )}

                            {achievement.unlocked && (
                                <div className="flex items-center gap-2 text-sm">
                                    <Zap className="h-4 w-4 text-yellow-400" />
                                    <span className="text-yellow-300">{achievement.points} pts</span>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </Card>

            {/* Recent Activity */}
            <Card className="bg-slate-900 border-slate-700 p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Recent Achievements</h3>
                <div className="space-y-3">
                    {stats.achievements
                        .filter(a => a.unlocked)
                        .sort((a, b) =>
                            (b.unlockedAt?.getTime() || 0) - (a.unlockedAt?.getTime() || 0)
                        )
                        .slice(0, 5)
                        .map((achievement) => (
                            <div
                                key={achievement.id}
                                className="flex items-center gap-3 p-3 bg-slate-800 rounded-lg"
                            >
                                <div className="text-3xl">{achievement.icon}</div>
                                <div className="flex-1">
                                    <p className="font-medium text-white">{achievement.title}</p>
                                    <p className="text-xs text-slate-400">
                                        {achievement.unlockedAt?.toLocaleDateString()}
                                    </p>
                                </div>
                                <Badge className={getRarityColor(achievement.rarity)}>
                                    +{achievement.points} pts
                                </Badge>
                            </div>
                        ))}
                </div>
            </Card>
        </div>
    );
}
