// Implemented the SceneCard component to display individual scene data and actions.
import React from 'react';
import { Scene } from '../types';
import Loader from './Loader';

interface SceneCardProps {
  scene: Scene;
  sceneNumber: number;
  onGenerateImage: (sceneId:string) => void;
  onGenerateAudio: (sceneId: string) => void;
  onGenerateVideo: (sceneId: string) => void;
}

const SceneCard: React.FC<SceneCardProps> = ({
  scene,
  sceneNumber,
  onGenerateImage,
  onGenerateAudio,
  onGenerateVideo,
}) => {
  const handlePlayAudio = () => {
    if (scene.audioUrl) {
      const audio = new Audio(scene.audioUrl);
      audio.play();
    }
  };

  return (
    <div className="bg-gray-800 rounded-xl overflow-hidden shadow-lg border border-purple-500/20 transition-all duration-300 hover:shadow-purple-500/20 hover:border-purple-500/40">
      <div className="grid grid-cols-1 md:grid-cols-2">
        {/* Image/Video Column */}
        <div className="relative aspect-video bg-gray-900 flex items-center justify-center">
          {scene.isGeneratingVideo && (
             <div className="absolute inset-0 bg-black bg-opacity-70 z-10 flex flex-col items-center justify-center">
                <Loader text={scene.videoGenerationStatus || 'Animating scene...'} />
                {scene.videoGenerationProgress !== undefined && (
                   <div className="w-4/5 bg-gray-700 rounded-full h-2.5 mt-4">
                     <div className="bg-purple-600 h-2.5 rounded-full" style={{ width: `${scene.videoGenerationProgress}%` }}></div>
                   </div>
                )}
             </div>
          )}
          {scene.videoUrl ? (
            <video src={scene.videoUrl} controls className="w-full h-full object-cover" />
          ) : scene.imageUrl ? (
            <img src={`data:image/jpeg;base64,${scene.imageUrl}`} alt={scene.description} className="w-full h-full object-cover" />
          ) : scene.isGeneratingImage ? (
            <Loader text="Generating visual..." />
          ) : (
            <div className="text-gray-500 text-center p-4">
              <p>Visual will appear here</p>
              <button
                onClick={() => onGenerateImage(scene.id)}
                disabled={scene.isGeneratingImage}
                className="mt-2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg shadow-md transition-transform duration-200 transform hover:scale-105 disabled:bg-gray-500 disabled:cursor-not-allowed"
              >
                Generate Visual
              </button>
            </div>
          )}
        </div>

        {/* Details and Actions Column */}
        <div className="p-6 flex flex-col">
          <h3 className="text-2xl font-bold font-display text-purple-400 mb-2">Scene {sceneNumber}</h3>
          <div className="flex-grow">
            <p className="text-gray-300 mb-4"><span className='font-semibold text-gray-100'>Description:</span> {scene.description}</p>
            <p className="text-gray-300 italic mb-2"><span className='font-semibold text-gray-100 not-italic'>Narration:</span> "{scene.narration}"</p>
            {scene.translatedNarration && scene.translatedNarration.toLowerCase() !== scene.narration.toLowerCase() && (
                <p className="text-gray-400 italic text-sm mb-6"><span className='font-semibold text-gray-200 not-italic'>Translation:</span> "{scene.translatedNarration}"</p>
            )}
          </div>
          
          {scene.error && <p className="text-red-400 mb-4 text-sm">Error: {scene.error}</p>}

          <div className="mt-auto space-y-3">
            {scene.imageUrl && (
              <div className="flex items-center space-x-3">
                {scene.audioUrl ? (
                  <button onClick={handlePlayAudio} className="flex-1 bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-lg shadow-md transition-transform duration-200 transform hover:scale-105">
                    Play Narration
                  </button>
                ) : (
                  <button
                    onClick={() => onGenerateAudio(scene.id)}
                    disabled={scene.isGeneratingAudio}
                    className="flex-1 bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-lg shadow-md transition-transform duration-200 transform hover:scale-105 disabled:bg-gray-500 disabled:cursor-not-allowed"
                  >
                    {scene.isGeneratingAudio ? 'Generating...' : 'Generate Narration'}
                  </button>
                )}
              </div>
            )}
             {scene.imageUrl && scene.audioUrl && (
                <button
                    onClick={() => onGenerateVideo(scene.id)}
                    disabled={scene.isGeneratingVideo}
                    className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 px-4 rounded-lg shadow-lg transition-all duration-300 text-lg transform hover:scale-105 disabled:bg-gray-500 disabled:cursor-not-allowed"
                >
                    {scene.isGeneratingVideo ? 'Animating...' : '✨ Animate Scene'}
                </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SceneCard;