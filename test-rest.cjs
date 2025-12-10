
const https = require('https');
require('dotenv').config();

const API_KEY = process.env.VITE_GEMINI_API_KEY;

if (!API_KEY) {
    console.error("No API KEY found");
    process.exit(1);
}

const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${API_KEY}`;

https.get(url, (res) => {
    let data = '';
    res.on('data', (chunk) => data += chunk);
    res.on('end', () => {
        try {
            const json = JSON.parse(data);
            if (json.error) {
                console.error("API Error:", json.error.message);
            } else if (json.models) {
                const fs = require('fs');
                fs.writeFileSync('available_models.json', JSON.stringify(json.models, null, 2));
                console.log("✅ Written models to available_models.json");
                console.log("✅ Available Models:");
                json.models.forEach(m => {
                    if (m.supportedGenerationMethods.includes("generateContent")) {
                        console.log(`- ${m.name}`);
                    }
                });
            } else {
                console.log("Unknown response:", data);
            }
        } catch (e) {
            console.error("Parse Error:", e.message, data);
        }
    });
}).on('error', (e) => {
    console.error("Request Error:", e.message);
});
