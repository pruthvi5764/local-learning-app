
const { GoogleGenerativeAI } = require("@google/generative-ai");
require('dotenv').config();

const API_KEY = process.env.VITE_GEMINI_API_KEY;

if (!API_KEY) {
    console.error("No API KEY found in .env");
    process.exit(1);
}

const genAI = new GoogleGenerativeAI(API_KEY);

async function listModels() {
    console.log("Fetching available models...");

    const modelsToProbe = [
        "gemini-1.5-flash",
        "gemini-1.5-flash-latest",
        "gemini-pro",
        "gemini-1.0-pro",
        "gemini-1.5-pro",
        "gemini-1.5-pro-latest"
    ];

    for (const modelName of modelsToProbe) {
        try {
            process.stdout.write(`Testing ${modelName}... `);
            const model = genAI.getGenerativeModel({ model: modelName });
            const result = await model.generateContent("Hello, strictly return the word 'WORKING'.");
            const response = await result.response;
            console.log(`✅ SUCCESS! Response: ${response.text()}`);
            return; // Stop at first working one
        } catch (e) {
            console.log(`❌ FAILED: ${e.message.split(' ').slice(0, 10).join(' ')}...`);
        }
    }
    console.log("No working models found in probe list.");
}

listModels();
