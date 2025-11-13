import React from 'react';

interface HeaderProps {
    projectTitle: string;
}

const Header: React.FC<HeaderProps> = ({ projectTitle }) => {
    return (
        <header className="mb-8 md:mb-12 text-center">
            <h1 className="text-4xl md:text-6xl font-bold font-display text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-500 mb-2">
                DreamFrame AI Studio
            </h1>
            <p className="text-lg md:text-xl text-gray-400 mb-6">Your AI Animation Co-Director</p>
            {projectTitle && (
                <div className="mt-4 p-4 bg-gray-800/50 border border-purple-500/20 rounded-lg inline-block">
                    <h2 className="text-2xl md:text-3xl font-semibold text-gray-200">
                        Project: <span className="text-purple-400">{projectTitle}</span>
                    </h2>
                </div>
            )}
        </header>
    );
};

export default Header;
