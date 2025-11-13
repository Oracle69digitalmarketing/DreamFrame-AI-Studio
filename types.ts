// Implemented type definitions for the application, including Scene, Project, and GenerationState.
export interface Scene {
  id: string;
  description: string; // The scene's description from the storyboard
  narration: string;   // The narration script for this scene
  translatedNarration?: string; // For translated audio generation
  imagePrompt: string; // The prompt used to generate the image
  imageUrl?: string;    // Base64 encoded image data
  audioUrl?: string;    // URL for the generated audio
  videoUrl?: string;    // URL for the generated video
  videoOperationId?: string; // To track Veo generation
  isGeneratingImage: boolean;
  isGeneratingAudio: boolean;
  isGeneratingVideo: boolean;
  videoGenerationProgress?: number; // 0-100
  videoGenerationStatus?: string;
  error?: string; // To store any error messages
}

export interface Project {
  title: string;
  storyPrompt: string;
  scenes: Scene[];
}

export type GenerationState = 'idle' | 'generating_story' | 'generating_scenes' | 'generating_video' | 'complete' | 'error';