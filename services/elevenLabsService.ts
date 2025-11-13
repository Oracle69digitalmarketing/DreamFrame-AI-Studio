// NOTE: In a real application, you would use the official elevenlabs npm package.
// For this environment, we'll use the REST API directly.

// Best Practice: Use environment variables for API keys instead of hardcoding them.
const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY;
const API_URL = "https://api.elevenlabs.io/v1/text-to-speech";

if (!ELEVENLABS_API_KEY) {
  console.warn("ELEVENLABS_API_KEY environment variable not set. Audio generation will fail.");
}

export const generateAudio = async (text: string, voiceId: string): Promise<string> => {
  if (!ELEVENLABS_API_KEY) {
    return Promise.reject(new Error("ElevenLabs API key is not configured."));
  }
  
  const headers = {
    "Accept": "audio/mpeg",
    "Content-Type": "application/json",
    "xi-api-key": ELEVENLABS_API_KEY,
  };

  const body = JSON.stringify({
    text: text,
    model_id: "eleven_multilingual_v2",
    voice_settings: {
      stability: 0.5,
      similarity_boost: 0.75,
      style: 0.2,
      use_speaker_boost: true,
    },
  });

  try {
    const response = await fetch(`${API_URL}/${voiceId}`, {
      method: "POST",
      headers,
      body,
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.detail?.message || `ElevenLabs API request failed with status ${response.status}`);
    }

    const audioBlob = await response.blob();
    const audioUrl = URL.createObjectURL(audioBlob);
    return audioUrl;

  } catch (error) {
    console.error("Error generating audio with ElevenLabs API:", error);
    if (error instanceof Error) {
        return Promise.reject(new Error(`Failed to generate audio: ${error.message}`));
    }
    return Promise.reject(new Error("An unknown error occurred while generating the audio."));
  }
};