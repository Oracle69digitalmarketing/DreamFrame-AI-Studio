// Implemented a service to export project assets into a single ZIP file.
import { Scene } from '../types';

// This function will save the blob to a file
const saveAs = (blob: Blob, filename: string) => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(link.href);
};

export const exportProjectAssets = async (projectName: string, scenes: Scene[]) => {
    console.log("Exporting project assets as a ZIP package...");
    // @ts-ignore
    const zip = new window.JSZip();
    const sanitizedProjectName = projectName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    
    // Create a markdown file with the script
    const scriptParts = scenes.map((scene, index) => {
        return `## Scene ${index + 1}\n\n**Description:** ${scene.description}\n\n**Narration:** "${scene.narration}"\n\n---\n\n`;
    });
    const scriptContent = `# Project: ${projectName}\n\n` + scriptParts.join('');
    zip.file(`${sanitizedProjectName}/script.md`, scriptContent);

    // Add all assets to the zip, fetching them first
    const assetPromises = scenes.map(async (scene, i) => {
        // Only create a folder if there's at least one asset for the scene
        if (scene.imageUrl || scene.audioUrl || scene.videoUrl) {
            const sceneFolder = zip.folder(`${sanitizedProjectName}/scene_${i + 1}`);
            if (!sceneFolder) return;

            if (scene.imageUrl) {
                const imageResponse = await fetch(`data:image/jpeg;base64,${scene.imageUrl}`);
                const imageBlob = await imageResponse.blob();
                sceneFolder.file(`visual.jpg`, imageBlob);
            }
            if (scene.audioUrl) {
                const audioResponse = await fetch(scene.audioUrl);
                const audioBlob = await audioResponse.blob();
                sceneFolder.file(`narration.mp3`, audioBlob);
            }
            if (scene.videoUrl) {
                const videoResponse = await fetch(scene.videoUrl);
                const videoBlob = await videoResponse.blob();
                sceneFolder.file(`video.mp4`, videoBlob);
            }
        }
    });

    await Promise.all(assetPromises);

    zip.generateAsync({ type: "blob" })
        .then(function(content: Blob) {
            saveAs(content, `${sanitizedProjectName}_project.zip`);
        });
    
    console.log("ZIP package generation complete.");
};