


// Verify Groq API Key
export async function verifyGroqKey(apiKey: string): Promise<boolean> {
    if (!apiKey.startsWith("gsk_")) return false;
    try {
        const response = await fetch("https://api.groq.com/openai/v1/models", {
            headers: {
                "Authorization": `Bearer ${apiKey}`,
                "Content-Type": "application/json"
            }
        });
        return response.ok;
    } catch (e) {
        console.error("Groq Verification Failed", e);
        return false;
    }
}

// Verify OpenAI API Key
export async function verifyOpenAIKey(apiKey: string): Promise<boolean> {
    if (!apiKey.startsWith("sk-")) return false;
    try {
        const response = await fetch("https://api.openai.com/v1/models", {
            headers: {
                "Authorization": `Bearer ${apiKey}`,
            }
        });
        return response.ok;
    } catch (e) {
        console.error("OpenAI Verification Failed", e);
        return false;
    }
}

// Verify YouTube API Key
export async function verifyYouTubeKey(apiKey: string): Promise<boolean> {
    try {
        // Try a simple search for "test"
        const response = await fetch(`https://www.googleapis.com/youtube/v3/search?part=snippet&q=test&maxResults=1&key=${apiKey}`);
        return response.ok;
    } catch (e) {
        console.error("YouTube Verification Failed", e);
        return false;
    }
}
