
import { GoogleGenerativeAI } from "@google/generative-ai";

// Hardcoded key from .env
const API_KEY = "AIzaSyBroPmqO3EtFvYRP3I4YN2Z5VoWBm4QXI8";

const MODELS = ["gemini-2.0-flash", "gemini-2.0-flash-001", "gemini-2.5-flash", "gemini-pro-latest"];

async function testConnection() {
    console.log("Initializing Gemini Client...");
    const genAI = new GoogleGenerativeAI(API_KEY);

    for (const modelName of MODELS) {
        console.log(`\nTesting Model: ${modelName}`);
        try {
            const model = genAI.getGenerativeModel({ model: modelName });
            const result = await model.generateContent("Hello, are you working?");
            const response = await result.response;
            console.log(`✅ SUCCESS! Response: ${response.text()}`);
            return;
        } catch (error) {
            console.error(`❌ FAILED: ${error.message}`);
            // console.error("Error Details:", error);
        }
    }
    console.log("\n❌ All models failed.");
}

testConnection();
