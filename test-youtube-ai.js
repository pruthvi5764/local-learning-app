// Test script for YouTube AI Service
import { getVideoForTopic, searchVideos, getVideoMetadata } from './src/lib/youtube-ai-service';

console.log('🧪 Testing YouTube AI Service\n');

async function testVideoSearch() {
    console.log('=== Test 1: Get Single Video for Topic ===');

    const topics = ['React Hooks', 'Python Machine Learning', 'Docker Tutorial'];

    for (const topic of topics) {
        try {
            console.log(`\nSearching for: "${topic}"`);
            const videoId = await getVideoForTopic(topic);
            console.log(`✅ Found video: https://youtube.com/watch?v=${videoId}`);
        } catch (error) {
            console.error(`❌ Failed for "${topic}":`, error.message);
        }
    }
}

async function testMultipleVideos() {
    console.log('\n\n=== Test 2: Search Multiple Videos ===');

    try {
        console.log('\nSearching for: "JavaScript Tutorial"');
        const result = await searchVideos('JavaScript Tutorial', 5);
        console.log(`✅ Found ${result.videos.length} videos via ${result.source}`);

        result.videos.forEach((video, i) => {
            console.log(`\n${i + 1}. ${video.title}`);
            console.log(`   Channel: ${video.channelTitle}`);
            console.log(`   Views: ${video.viewCount?.toLocaleString() || 'N/A'}`);
            console.log(`   Score: ${video.relevanceScore?.toFixed(1) || 'N/A'}`);
            console.log(`   URL: https://youtube.com/watch?v=${video.id}`);
        });
    } catch (error) {
        console.error('❌ Search failed:', error.message);
    }
}

async function testFallbacks() {
    console.log('\n\n=== Test 3: Fallback Videos ===');

    const fallbackTopics = ['javascript', 'python', 'react', 'unknown-topic-xyz'];

    for (const topic of fallbackTopics) {
        try {
            console.log(`\nTesting fallback for: "${topic}"`);
            const videoId = await getVideoForTopic(topic);
            console.log(`✅ Fallback video: https://youtube.com/watch?v=${videoId}`);
        } catch (error) {
            console.error(`❌ Failed:`, error.message);
        }
    }
}

async function runTests() {
    try {
        await testVideoSearch();
        await testMultipleVideos();
        await testFallbacks();

        console.log('\n\n✅ All tests completed!');
    } catch (error) {
        console.error('\n\n❌ Test suite failed:', error);
    }
}

runTests();
