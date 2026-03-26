
import { YoutubeTranscript } from 'youtube-transcript';

export default async function handler(req, res) {
    const { videoId } = req.query;

    if (!videoId) {
        return res.status(400).json({ error: 'Missing videoId' });
    }

    try {
        const transcript = await YoutubeTranscript.fetchTranscript(videoId);
        // Return full transcript array
        // Format: { text: string, duration: number, offset: number }[]
        // We can join it or filter it. Let's return the raw list for maximum power.
        return res.status(200).json(transcript);
    } catch (error) {
        console.error('Transcript Fetch Error:', error);
        return res.status(500).json({ error: 'Failed to fetch transcript', details: error.message });
    }
}
