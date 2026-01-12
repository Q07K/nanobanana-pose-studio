import { GoogleGenerativeAI, type Part } from '@google/generative-ai';

export async function generateEditedImage(
    apiKey: string,
    modelName: string,
    sourceImageBase64: string,
    poseImageBase64: string,
    backgroundColor: string,
    userPrompt?: string
): Promise<string> {
    if (!apiKey) throw new Error('API Key is required');

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: modelName });

    // Helper to convert base64 data URL to Part
    const fileToPart = (dataUrl: string): Part => {
        const match = dataUrl.match(/^data:(.+);base64,(.+)$/);
        if (!match) throw new Error('Invalid Data URL');
        return {
            inlineData: {
                data: match[2]!,
                mimeType: match[1]!,
            },
        };
    };

    const sourcePart = fileToPart(sourceImageBase64);
    const posePart = fileToPart(poseImageBase64);

    const prompt = `
    Generate a high-quality image based on the provided inputs.
    1. The first image is the SOURCE Character. Use this character's appearance (face, clothes, style).
    2. The second image is a HIGH-CONTRAST POSE REFERENCE (white figure on black). Use this EXACT pose for the character.
    - Match the limb angles, head orientation, and camera perspective precisely.
    - The character should look like they are in the same position as the white figure.
    3. The Background Color should be ${backgroundColor}.
    
    ${userPrompt ? `Additional Instructions: ${userPrompt}` : ''}
    
    Output ONLY ` + ((modelName.includes('image')) ? 'the generated image.' : 'a description (model limitation).');

    try {
        const result = await model.generateContent([
            prompt,
            sourcePart,
            posePart
        ]);

        const response = await result.response;

        // Check for inline images in the response
        if (response.candidates && response.candidates.length > 0) {
            const parts = response.candidates[0]?.content?.parts;
            if (parts) {
                for (const part of parts) {
                    if ('inlineData' in part && part.inlineData) {
                        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
                    }
                }
            }
        }

        return response.text();
    } catch (error) {
        console.error("Gemini API Error:", error);
        throw error;
    }
}
