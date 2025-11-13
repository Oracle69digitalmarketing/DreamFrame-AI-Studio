// Implemented the SceneList component to render a list of scenes.
import React from 'react';
import { Scene } from '../types';
import SceneCard from './SceneCard';

interface SceneListProps {
  scenes: Scene[];
  onGenerateImage: (sceneId: string) => void;
  onGenerateAudio: (sceneId: string) => void;
  onGenerateVideo: (sceneId: string) => void;
}

const SceneList: React.FC<SceneListProps> = ({
  scenes,
  onGenerateImage,
  onGenerateAudio,
  onGenerateVideo,
}) => {
  return (
    <div className="space-y-8">
      {scenes.map((scene, index) => (
        <SceneCard
          key={scene.id}
          scene={scene}
          sceneNumber={index + 1}
          onGenerateImage={onGenerateImage}
          onGenerateAudio={onGenerateAudio}
          onGenerateVideo={onGenerateVideo}
        />
      ))}
    </div>
  );
};

export default SceneList;
