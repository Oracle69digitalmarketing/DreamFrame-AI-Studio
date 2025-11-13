import React from 'react';

interface ApiKeyModalProps {
  onKeySelected: () => void;
}

const ApiKeyModal: React.FC<ApiKeyModalProps> = ({ onKeySelected }) => {
  const handleSelectKey = async () => {
    try {
      // @ts-ignore
      await window.aistudio.openSelectKey();
      onKeySelected();
    } catch (e) {
      console.error("Error opening API key selection dialog:", e);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50 backdrop-blur-sm">
      <div className="bg-gray-800 rounded-xl shadow-2xl p-8 max-w-md w-full text-center border border-purple-500/30">
        <h2 className="text-3xl font-bold text-white font-display mb-4">Welcome to DreamFrame AI Studio</h2>
        <p className="text-gray-300 mb-6">
          To enable the **Magic Animate** video generation feature, please select a Google AI Studio API key. This key must be associated with a project that has billing enabled.
        </p>
        <button
          onClick={handleSelectKey}
          className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 px-4 rounded-lg shadow-lg transition-all duration-300 text-lg transform hover:scale-105"
        >
          Select API Key
        </button>
        <p className="text-gray-400 text-sm mt-4">
          For more information, see the{' '}
          <a
            href="https://ai.google.dev/gemini-api/docs/billing"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-400 hover:underline"
          >
            billing documentation
          </a>.
        </p>
      </div>
    </div>
  );
};

export default ApiKeyModal;
