// Implemented the full logic for the StoryEngine component to orchestrate the AI story creation process.
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Project, Scene, GenerationState } from '../types';
import { STORYBOARD_SYSTEM_INSTRUCTION, ELEVENLABS_VOICES, SUPPORTED_LANGUAGES } from '../constants';
import * as geminiService from '../services/geminiService';
import { generateAudio } from '../services/elevenLabsService';
import { exportProjectAssets } from '../services/exportService';
import Header from './Header';
import SceneList from './SceneList';
import Loader from './Loader';
import ApiKeyModal from './ApiKeyModal';

const StoryEngine: React.FC = () => {
  const [hasApiKey, setHasApiKey] = useState(false);
  const [showApiKeyModal, setShowApiKeyModal] = useState(false);
  const [project, setProject] = useState<Project | null>(null);
  const [projectTitle, setProjectTitle] = useState('');
  const [storyPrompt, setStoryPrompt] = useState('');
  const [animationStyle, setAnimationStyle] = useState('');
  const [selectedVoice, setSelectedVoice] = useState(Object.values(ELEVENLABS_VOICES)[0]);
  const [selectedLanguage, setSelectedLanguage] = useState('English');
  const [generationState, setGenerationState] = useState<GenerationState>('idle');
  const [error, setError] = useState<string | null>(null);

  const pollingIntervals = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const checkApiKey = useCallback(async () => {
    // @ts-ignore
    if (window.aistudio && await window.aistudio.hasSelectedApiKey()) {
      setHasApiKey(true);
      setShowApiKeyModal(false);
      return true;
    }
    setShowApiKeyModal(true);
    return false;
  }, []);

  useEffect(() => {
    // We will now check for the API key when an action is performed,
    // instead of on page load, to ensure the UI is always visible initially.
    
    // Cleanup polling on unmount
    return () => {
        Object.values(pollingIntervals.current).forEach(clearInterval);
    };
  }, []);

  const handleApiKeySelected = () => {
    // Optimistically assume key is selected to close modal.
    setHasApiKey(true);
    setShowApiKeyModal(false);
    geminiService.resetGeminiClient(); // Re-initialize client with new key
  };
  
  const handleApiError = useCallback((e: unknown) => {
    const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
    setError(errorMessage);
    if (errorMessage.includes("API key not found")) {
        setHasApiKey(false);
        setShowApiKeyModal(true);
    }
  }, []);
  
  const updateScene = useCallback((sceneId: string, updates: Partial<Scene>) => {
    setProject(prev => {
        if (!prev) return null;
        const newScenes = prev.scenes.map(s => s.id === sceneId ? { ...s, ...updates } : s);
        return { ...prev, scenes: newScenes };
    });
  }, []);

  const handleGenerateImage = useCallback(async (sceneId: string, currentScenes?: Scene[]) => {
    if (!await checkApiKey()) return;
    const scenes = currentScenes || project?.scenes || [];
    const scene = scenes.find(s => s.id === sceneId);
    if (!scene) return;

    updateScene(sceneId, { isGeneratingImage: true, error: undefined });
    try {
        const imageBase64 = await geminiService.generateImageForScene(scene.imagePrompt);
        updateScene(sceneId, { imageUrl: imageBase64, isGeneratingImage: false });
    } catch (e) {
        handleApiError(e);
        updateScene(sceneId, { isGeneratingImage: false, error: e instanceof Error ? e.message : "Image generation failed" });
    }
  }, [project, checkApiKey, updateScene, handleApiError]);

  const handleGenerateAudio = useCallback(async (sceneId: string, currentScenes?: Scene[]) => {
    const scenes = currentScenes || project?.scenes || [];
    const scene = scenes.find(s => s.id === sceneId);
    if (!scene) return;

    updateScene(sceneId, { isGeneratingAudio: true, error: undefined });
    try {
        const textToSpeak = await geminiService.translateText(scene.narration, selectedLanguage);
        updateScene(sceneId, { translatedNarration: textToSpeak });
        const audioUrl = await generateAudio(textToSpeak, selectedVoice);
        updateScene(sceneId, { audioUrl: audioUrl, isGeneratingAudio: false });
    } catch (e) {
        console.error(e);
        updateScene(sceneId, { isGeneratingAudio: false, error: e instanceof Error ? e.message : "Audio generation failed" });
    }
  }, [project, selectedLanguage, selectedVoice, updateScene]);

  const pollVideoStatus = useCallback(async (sceneId: string, operation: any) => {
    pollingIntervals.current[sceneId] = setInterval(async () => {
        try {
            const updatedOperation = await geminiService.checkVideoGenerationStatus(operation);
            
            const progress = (updatedOperation.metadata?.progressPercent || 0);
            updateScene(sceneId, { videoGenerationProgress: progress, videoGenerationStatus: `Animating... (${progress}%)` });

            if (updatedOperation.done) {
                clearInterval(pollingIntervals.current[sceneId]);
                delete pollingIntervals.current[sceneId];
                if (updatedOperation.response) {
                    const videoUrl = await geminiService.getVideoUrlFromOperation(updatedOperation);
                    updateScene(sceneId, { videoUrl, isGeneratingVideo: false, videoGenerationProgress: 100, videoGenerationStatus: 'Complete' });
                } else {
                    throw new Error("Video generation finished but no response was found.");
                }
            }
        } catch (e) {
            clearInterval(pollingIntervals.current[sceneId]);
            delete pollingIntervals.current[sceneId];
            handleApiError(e);
            updateScene(sceneId, { isGeneratingVideo: false, error: e instanceof Error ? e.message : "Video polling failed." });
        }
    }, 10000); // Poll every 10 seconds
  }, [updateScene, handleApiError]);

  const handleGenerateVideo = useCallback(async (sceneId: string) => {
    if (!await checkApiKey()) return;
    
    const scene = project?.scenes.find(s => s.id === sceneId);
    if (!scene || !scene.imageUrl) return;

    updateScene(sceneId, { isGeneratingVideo: true, videoGenerationProgress: 0, videoGenerationStatus: 'Starting animation...' , error: undefined });
    try {
        const operation = await geminiService.startVideoGeneration(scene.description, scene.imageUrl);
        updateScene(sceneId, { videoOperationId: operation.name });
        pollVideoStatus(sceneId, operation);
    } catch (e) {
        handleApiError(e);
        updateScene(sceneId, { isGeneratingVideo: false, error: e instanceof Error ? e.message : "Video generation failed" });
    }
  }, [project, checkApiKey, pollVideoStatus, updateScene, handleApiError]);


  const handleGenerateStoryboard = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!projectTitle.trim() || !storyPrompt.trim() || !animationStyle.trim()) {
        setError('Please fill out all fields: Project Title, Story Idea, and Animation Style.');
        return;
    }
    
    if (!await checkApiKey()) return;

    setGenerationState('generating_story');
    setProject({ title: projectTitle, storyPrompt, scenes: [] });

    try {
      const sceneData = await geminiService.generateStoryboard(
        storyPrompt,
        animationStyle,
        STORYBOARD_SYSTEM_INSTRUCTION
      );
      const newScenes: Scene[] = sceneData.map((data) => ({
        ...data,
        id: `${Date.now()}-${Math.random()}`, // Simple unique ID
        isGeneratingImage: false,
        isGeneratingAudio: false,
        isGeneratingVideo: false,
      }));
      setProject((prev) => (prev ? { ...prev, scenes: newScenes } : null));
      setGenerationState('complete');
    } catch (e) {
      handleApiError(e);
      setGenerationState('error');
    }
  };

  const handleGenerateAllAssets = () => {
    if (!project) return;
    setGenerationState('generating_scenes');
    project.scenes.forEach(scene => {
        handleGenerateImage(scene.id, project.scenes);
        handleGenerateAudio(scene.id, project.scenes);
    });
  };

  const handleExport = () => {
    if (project && project.scenes.length > 0) {
        exportProjectAssets(project.title, project.scenes);
    }
  };
  
  const areAllAssetsGenerated = project && project.scenes.every(s => s.imageUrl && s.audioUrl);

  const renderContent = () => {
    switch (generationState) {
      case 'generating_story':
        return <Loader text="Generating your storyboard..." />;
      case 'generating_scenes':
      case 'complete':
        if (project && project.scenes.length > 0) {
          return (
            <div>
              <div className="text-center mb-8 flex flex-wrap justify-center gap-4">
                  <button
                    onClick={handleGenerateAllAssets}
                    disabled={generationState === 'generating_scenes'}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg shadow-lg transition-all duration-300 text-lg transform hover:scale-105 disabled:bg-gray-600 disabled:cursor-not-allowed"
                  >
                    {generationState === 'generating_scenes' ? 'Generating Assets...' : 'Generate All Assets'}
                  </button>
                  <button
                    onClick={handleExport}
                    disabled={!areAllAssetsGenerated}
                    className="bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-6 rounded-lg shadow-lg transition-all duration-300 text-lg transform hover:scale-105 disabled:bg-gray-600 disabled:cursor-not-allowed"
                  >
                    Export Project Package
                </button>
               </div>
              <SceneList
                scenes={project.scenes}
                onGenerateImage={handleGenerateImage}
                onGenerateAudio={handleGenerateAudio}
                onGenerateVideo={handleGenerateVideo}
              />
            </div>
          );
        }
        return <p>Something went wrong. No scenes were generated.</p>;
      case 'error':
        return <p className="text-red-400 text-center text-lg">{error}</p>;
      case 'idle':
      default:
        return null;
    }
  };

  return (
    <div>
        {showApiKeyModal && <ApiKeyModal onKeySelected={handleApiKeySelected} />}
        <Header projectTitle={project?.title || ''} />
      
        {(!project || generationState === 'idle') && (
        <div className="max-w-3xl mx-auto bg-gray-800/50 p-8 rounded-xl border border-purple-500/20 shadow-2xl">
          <form onSubmit={handleGenerateStoryboard}>
            <div className="space-y-6">
                <div>
                    <label htmlFor="project-title" className="block text-xl font-semibold mb-2 text-gray-200">
                      Project Title
                    </label>
                    <input
                      type="text"
                      id="project-title"
                      value={projectTitle}
                      onChange={(e) => setProjectTitle(e.target.value)}
                      placeholder="e.g., The Last Starlight"
                      className="w-full p-3 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-colors"
                      disabled={generationState !== 'idle'}
                    />
                </div>
                <div>
                     <label htmlFor="story-prompt" className="block text-xl font-semibold mb-2 text-gray-200">
                       Story Idea
                     </label>
                     <textarea
                       id="story-prompt"
                       value={storyPrompt}
                       onChange={(e) => setStoryPrompt(e.target.value)}
                       placeholder="e.g., A friendly robot discovers a magical garden"
                       className="w-full h-24 p-3 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-colors"
                       disabled={generationState !== 'idle'}
                     />
                </div>
                 <div>
                    <label htmlFor="animation-style" className="block text-xl font-semibold mb-2 text-gray-200">
                      Animation Style
                    </label>
                    <input
                      type="text"
                      id="animation-style"
                      value={animationStyle}
                      onChange={(e) => setAnimationStyle(e.target.value)}
                      placeholder="e.g., Whimsical claymation, Dark gothic anime"
                      className="w-full p-3 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-colors"
                      disabled={generationState !== 'idle'}
                    />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label htmlFor="voice-select" className="block text-xl font-semibold mb-2 text-gray-200">
                          Narrator Voice
                        </label>
                        <select
                          id="voice-select"
                          value={selectedVoice}
                          onChange={(e) => setSelectedVoice(e.target.value)}
                          className="w-full p-3 bg-gray-900 border border-gray-700 rounded-lg text-white focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-colors"
                        >
                          {Object.entries(ELEVENLABS_VOICES).map(([name, id]) => (
                            <option key={id} value={id}>{name}</option>
                          ))}
                        </select>
                    </div>
                     <div>
                        <label htmlFor="language-select" className="block text-xl font-semibold mb-2 text-gray-200">
                          Narration Language
                        </label>
                        <select
                          id="language-select"
                          value={selectedLanguage}
                          onChange={(e) => setSelectedLanguage(e.target.value)}
                          className="w-full p-3 bg-gray-900 border border-gray-700 rounded-lg text-white focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-colors"
                        >
                          {Object.entries(SUPPORTED_LANGUAGES).map(([name, code]) => (
                            <option key={code} value={code}>{name}</option>
                          ))}
                        </select>
                    </div>
                </div>
            </div>
            {error && <p className="text-red-400 mt-4 text-center">{error}</p>}
            <button
              type="submit"
              className="mt-8 w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 px-4 rounded-lg shadow-lg transition-all duration-300 text-lg transform hover:scale-105 disabled:bg-gray-600 disabled:cursor-not-allowed"
              disabled={generationState !== 'idle' || !storyPrompt.trim() || !projectTitle.trim() || !animationStyle.trim()}
            >
              Create Story & Scenes
            </button>
          </form>
        </div>
        )}
      
        <div className="mt-12">
          {renderContent()}
        </div>
    </div>
  );
};

export default StoryEngine;