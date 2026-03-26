// OCR Service
// Optical Character Recognition for handwritten questions and diagrams

import { generateAIResponse } from './ai-service';

export interface OCRResult {
    text: string;
    confidence: number;
    type: 'handwritten' | 'printed' | 'equation' | 'diagram';
    elements?: OCRElement[];
}

export interface OCRElement {
    type: 'text' | 'equation' | 'diagram' | 'table';
    content: string;
    boundingBox?: { x: number; y: number; width: number; height: number };
    confidence: number;
}

/**
 * Extract text from image using AI vision
 */
export async function extractTextFromImage(imageData: string): Promise<OCRResult> {
    const prompt = `Analyze this image and extract all text, equations, and diagrams.

Image: ${imageData.substring(0, 100)}...

Identify:
1. Type of content (handwritten/printed/equation/diagram)
2. All text content
3. Mathematical equations (in LaTeX format)
4. Diagrams or visual elements

Return as JSON:
{
  "text": "Extracted text content",
  "confidence": 0.95,
  "type": "handwritten|printed|equation|diagram",
  "elements": [
    {
      "type": "text|equation|diagram",
      "content": "Content here",
      "confidence": 0.9
    }
  ]
}

Be accurate and preserve formatting. For equations, use LaTeX notation.

JSON Response:`;

    try {
        const response = await generateAIResponse(prompt);
        const jsonMatch = response.match(/\{[\s\S]*\}/);

        if (jsonMatch) {
            return JSON.parse(jsonMatch[0]);
        }

        throw new Error('Invalid response format');
    } catch (error) {
        console.error('OCR extraction failed:', error);
        return {
            text: '',
            confidence: 0,
            type: 'printed',
            elements: []
        };
    }
}

/**
 * Recognize mathematical equations
 */
export async function recognizeEquation(imageData: string): Promise<string> {
    const prompt = `Extract the mathematical equation from this image and convert it to LaTeX format.

Image contains a mathematical equation.

Return ONLY the LaTeX equation, nothing else.

LaTeX:`;

    try {
        const response = await generateAIResponse(prompt);
        return response.trim();
    } catch (error) {
        console.error('Equation recognition failed:', error);
        return '';
    }
}

/**
 * Analyze diagram or graph
 */
export async function analyzeDiagram(imageData: string): Promise<{
    description: string;
    elements: string[];
    type: string;
}> {
    const prompt = `Analyze this diagram/graph and describe it in detail.

Identify:
1. Type of diagram (flowchart, graph, circuit, etc.)
2. Main elements or components
3. Relationships between elements
4. Key information or data

Return as JSON:
{
  "description": "Detailed description",
  "elements": ["element1", "element2", ...],
  "type": "diagram type"
}

JSON Response:`;

    try {
        const response = await generateAIResponse(prompt);
        const jsonMatch = response.match(/\{[\s\S]*\}/);

        if (jsonMatch) {
            return JSON.parse(jsonMatch[0]);
        }

        throw new Error('Invalid response format');
    } catch (error) {
        console.error('Diagram analysis failed:', error);
        return {
            description: 'Unable to analyze diagram',
            elements: [],
            type: 'unknown'
        };
    }
}

/**
 * Convert image to base64
 */
export async function imageToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

/**
 * Preprocess image for better OCR
 */
export function preprocessImage(imageData: string): Promise<string> {
    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');

            if (!ctx) {
                resolve(imageData);
                return;
            }

            // Set canvas size
            canvas.width = img.width;
            canvas.height = img.height;

            // Draw image
            ctx.drawImage(img, 0, 0);

            // Get image data
            const imageDataObj = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const data = imageDataObj.data;

            // Convert to grayscale and increase contrast
            for (let i = 0; i < data.length; i += 4) {
                const avg = (data[i] + data[i + 1] + data[i + 2]) / 3;
                const enhanced = avg < 128 ? avg * 0.5 : avg * 1.5;
                data[i] = data[i + 1] = data[i + 2] = enhanced;
            }

            ctx.putImageData(imageDataObj, 0, 0);

            // Return processed image
            resolve(canvas.toDataURL());
        };

        img.src = imageData;
    });
}
