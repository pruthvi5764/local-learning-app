# YouTube AI Service

A dedicated AI-powered service for finding the best educational YouTube videos with intelligent ranking and multi-source search strategy.

## Features

### 🎯 Multi-Source Search Strategy
1. **YouTube Data API v3** (Primary) - Direct search with advanced filtering
2. **AI Recommendations** (Secondary) - Specialized prompts for educational content
3. **Curated Fallbacks** (Tertiary) - Hand-picked quality videos for 50+ topics

### 🧠 Intelligent Video Ranking
Videos are scored based on:
- **Channel Authority (30%)** - Prioritizes trusted educational channels
- **Title Relevance (25%)** - Matches topic keywords
- **View Count (20%)** - Popular, proven content
- **Like Ratio (15%)** - Community approval
- **Recency (10%)** - Prefers recent content

### 📚 Trusted Educational Channels
- freeCodeCamp.org
- Fireship
- Traversy Media
- The Net Ninja
- Tech With Tim
- CS50 (Harvard)
- Computerphile
- Web Dev Simplified
- Code with Mosh
- The Coding Train

## Setup

### 1. Get YouTube Data API Key (Optional but Recommended)

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Enable **YouTube Data API v3**
4. Create credentials → API Key
5. Add to `.env`:
   ```bash
   VITE_YOUTUBE_API_KEY=your_api_key_here
   ```

**Note:** Without API key, the service falls back to AI recommendations and curated videos.

### 2. Configure AI Provider

The service uses your configured AI provider (Gemini/OpenAI/Custom) for video recommendations when API is unavailable.

Configure in: **Profile → AI Configuration**

## Usage

### Get Single Video for Topic
```typescript
import { getVideoForTopic } from '@/lib/youtube-ai-service';

const videoId = await getVideoForTopic('React Hooks');
// Returns: YouTube video ID (11 characters)
```

### Search Multiple Videos
```typescript
import { searchVideos } from '@/lib/youtube-ai-service';

const result = await searchVideos('Python Machine Learning', 10);
console.log(result.videos); // Array of YouTubeVideo objects
console.log(result.source); // 'api' | 'ai' | 'fallback'
```

### Get Video Metadata
```typescript
import { getVideoMetadata } from '@/lib/youtube-ai-service';

const metadata = await getVideoMetadata('dQw4w9WgXcQ');
console.log(metadata.title);
console.log(metadata.viewCount);
console.log(metadata.channelTitle);
```

## How It Works

### Search Flow
```
User requests video for topic
    ↓
Try YouTube Data API
    ↓ (if fails or no API key)
Try AI Recommendation
    ↓ (if fails)
Use Curated Fallback
    ↓
Return best video ID
```

### Ranking Algorithm
```typescript
Score = (Channel Authority × 0.30) +
        (Title Relevance × 0.25) +
        (View Count × 0.20) +
        (Like Ratio × 0.15) +
        (Recency × 0.10)
```

## API Response Types

### YouTubeVideo
```typescript
interface YouTubeVideo {
  id: string;              // Video ID
  title: string;           // Video title
  description: string;     // Video description
  channelTitle: string;    // Channel name
  channelId: string;       // Channel ID
  thumbnailUrl: string;    // Thumbnail URL
  publishedAt: string;     // ISO date string
  viewCount?: number;      // Total views
  likeCount?: number;      // Total likes
  duration?: string;       // ISO 8601 duration
  relevanceScore?: number; // Ranking score (0-100)
}
```

### VideoSearchResult
```typescript
interface VideoSearchResult {
  videos: YouTubeVideo[];
  source: 'api' | 'ai' | 'fallback';
  query: string;
}
```

## Curated Topics

The service includes curated videos for 50+ topics including:
- Programming languages (JavaScript, Python, TypeScript, Java, C++, etc.)
- Web frameworks (React, Vue, Angular, etc.)
- Backend technologies (Node.js, Express, databases)
- DevOps tools (Docker, Kubernetes, Git)
- Data science (ML, TensorFlow, PyTorch)
- Mobile development (Flutter, React Native)

## Performance

- **With API**: ~500ms average response time
- **AI Only**: ~2-3s average response time
- **Fallback**: Instant (<10ms)

## Limitations

- YouTube API has quota limits (10,000 units/day free tier)
- AI recommendations depend on model knowledge cutoff
- Fallback videos are manually curated and may become outdated

## Future Enhancements

- [ ] Video transcript analysis for better relevance
- [ ] User feedback loop for ranking improvement
- [ ] Playlist generation for learning paths
- [ ] Multi-language support
- [ ] Video quality assessment (audio/visual)
