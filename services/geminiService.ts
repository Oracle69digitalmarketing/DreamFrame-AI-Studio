// Implemented the Gemini service with functions for storyboard, image, and video generation.
import { GoogleGenAI, Type } from "@google/genai";
import { Scene } from "../types";

let ai: GoogleGenAI;

const getClient = () => {
  // A new GoogleGenAI instance must be created before making an API call
  // to ensure it always uses the most up-to-date API key from the dialog.
  ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
  return ai;
};

// Resets the client, to be called if API key changes or on error
export const resetGeminiClient = () => {
    ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
}


export const generateStoryboard = async (
  prompt: string,
  animationStyle: string,
  systemInstruction: string
): Promise<Omit<Scene, 'id' | 'isGeneratingImage' | 'isGeneratingAudio' | 'isGeneratingVideo'>[]> => {
  try {
    const ai = getClient();
    const fullPrompt = `Story Idea: "${prompt}"\n\nAnimation Style: "${animationStyle}"`;
    const response = await ai.models.generateContent({
      model: "gemini-2.5-pro", // Use pro for complex JSON generation
      contents: fullPrompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              description: {
                type: Type.STRING,
                description: "A concise, present-tense description of the action and setting in the scene.",
              },
              narration: {
                type: Type.STRING,
                description: "A short, engaging narration script for the scene.",
              },
              image_prompt: { 
                type: Type.STRING,
                description: "A detailed, descriptive prompt for an AI image generator to create the visual for this scene.",
              },
            },
            required: ["description", "narration", "image_prompt"],
          },
        },
      },
    });

    const jsonText = response.text.trim();
    const scenesData = JSON.parse(jsonText);

    // Map to our Scene type, specifically the imagePrompt field.
    return scenesData.map((scene: any) => ({
        description: scene.description,
        narration: scene.narration,
        imagePrompt: scene.image_prompt,
    }));
  } catch (error) {
    console.error("Error generating storyboard:", error);
    if (error instanceof Error && (error.message.includes("Requested entity was not found") || error.message.includes("API key not valid"))) {
        throw new Error("API key not found or invalid. Please select a valid API key.");
    }
    throw new Error("Failed to generate storyboard from Gemini.");
  }
};


export const generateImageForScene = async (prompt: string): Promise<string> => {
    try {
        const ai = getClient();
        const response = await ai.models.generateImages({
            model: 'imagen-4.0-generate-001',
            prompt: prompt,
            config: {
              numberOfImages: 1,
              outputMimeType: 'image/jpeg',
              aspectRatio: '16:9',
            },
        });

        if (response.generatedImages && response.generatedImages.length > 0) {
            return response.generatedImages[0].image.imageBytes;
        }
        throw new Error("No image was generated.");
    } catch (error) {
        console.error("Error generating image:", error);
        if (error instanceof Error && (error.message.includes("Requested entity was not found") || error.message.includes("API key not valid"))) {
            throw new Error("API key not found or invalid. Please select a valid API key.");
        }
        throw new Error("Failed to generate image from Gemini.");
    }
};

export const startVideoGeneration = async (prompt: string, imageBase64: string): Promise<any> => {
    try {
        const ai = getClient();
        let operation = await ai.models.generateVideos({
            model: 'veo-3.1-fast-generate-preview',
            prompt: prompt,
            image: {
                imageBytes: imageBase64,
                mimeType: 'image/jpeg',
            },
            config: {
                numberOfVideos: 1,
                resolution: '720p',
                aspectRatio: '16:9'
            }
        });
        return operation;
    } catch (error) {
        console.error("Error starting video generation:", error);
        if (error instanceof Error && (error.message.includes("Requested entity was not found") || error.message.includes("API key not valid"))) {
            throw new Error("API key not found or invalid. Please select a valid API key.");
        }
        throw new Error("Failed to start video generation with Gemini.");
    }
};

export const checkVideoGenerationStatus = async (operation: any): Promise<any> => {
    try {
        const ai = getClient();
        const updatedOperation = await ai.operations.getVideosOperation({ operation: operation });
        return updatedOperation;
    } catch (error) {
        console.error("Error checking video generation status:", error);
        if (error instanceof Error && (error.message.includes("Requested entity was not found") || error.message.includes("API key not valid"))) {
            throw new Error("API key not found or invalid. Please select a valid API key.");
        }
        throw new Error("Failed to check video generation status.");
    }
}

export const translateText = async (text: string, targetLanguage: string): Promise<string> => {
    if (targetLanguage.toLowerCase() === 'english') {
        return text;
    }
    try {
        const ai = getClient();
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: `Translate the following text to ${targetLanguage}. Only return the translated text, with no preamble or explanation: "${text}"`,
        });
        return response.text.trim();
    } catch (error) {
        console.error(`Error translating text to ${targetLanguage}:`, error);
        if (error instanceof Error && (error.message.includes("Requested entity was not found") || error.message.includes("API key not valid"))) {
            throw new Error("API key not found or invalid. Please select a valid API key.");
        }
        throw new Error(`Failed to translate text to ${targetLanguage}.`);
    }
};

export const getVideoUrlFromOperation = async (operation: any): Promise<string> => {
    const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!downloadLink) {
        throw new Error("Video URI not found in operation response.");
    }
    const response = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
    if (!response.ok) {
        throw new Error(`Failed to fetch video data: ${response.statusText}`);
    }
    const videoBlob = await response.blob();
    return URL.createObjectURL(videoBlob);
}