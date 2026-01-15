import { GoogleGenerativeAI, type Part } from '@google/generative-ai';

export async function generateEditedImage(
    apiKey: string,
    modelName: string,
    sourceImageBase64: string,
    poseImageBase64: string,
    backgroundColor: string,
    cameraState?: string,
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
    2. The second image is a POSE REFERENCE (white 3D figure on black). Use this EXACT pose and CAMERA ANGLE.
    - Match the CAMERA PERSPECTIVE precisely. If the reference is viewed from above (high angle), the output MUST be high angle. If from below, low angle.
    - Pay attention to FORESHORTENING of limbs caused by the camera view.
    - The character should look like they are in the exact same 3D space and orientation as the white figure.
    - CRITICAL: Do NOT "fix" or "correct" the pose to make it look more natural. If the reference pose is anatomically impossible or strange, replicate it EXACTLY as shown.
    - Ignore natural anatomical limits if the reference dictates otherwise.
    
    ${cameraState ? `3. 3D VIEWPORT CAMERA INFO:
    ${cameraState}
    Use this strict numeric data to understand the exact perspective (High/Low angle, Front/Back/Side view).` : ''}

    4. The Background Color should be ${backgroundColor}.
    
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
