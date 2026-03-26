const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'src', 'lib', 'ai-service.ts');
let content = fs.readFileSync(filePath, 'utf8');

// Replace all hardcoded Groq provider calls
content = content.replace(/, \{ provider: 'groq', model: 'llama-3\.1-8b-instant' \}/g, '');
content = content.replace(/, \{ provider: 'groq', model: 'llama-3\.3-70b-versatile' \}/g, '');

fs.writeFileSync(filePath, content, 'utf8');
console.log('✅ Removed all hardcoded Groq provider references');
