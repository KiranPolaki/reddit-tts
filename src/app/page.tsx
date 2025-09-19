"use client";

import { useState, useEffect } from "react";

export default function Home() {
  const [customText, setCustomText] = useState("");
  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<string>("");

  useEffect(() => {
    const loadVoices = () => {
      const availableVoices = speechSynthesis.getVoices();
      const maleVoices = availableVoices.filter((voice) => {
        const name = voice.name.toLowerCase();
        return (
          (voice.lang.startsWith("en-US") || voice.lang.startsWith("en-")) &&
          (name.includes("male") ||
            name.includes("guy") ||
            name.includes("david") ||
            name.includes("mark") ||
            name.includes("ryan") ||
            name.includes("jacob") ||
            name.includes("neural") ||
            name.includes("edge"))
        );
      });

      setVoices(maleVoices);

      const preferredVoice =
        maleVoices.find(
          (voice) =>
            voice.name.includes("Neural") ||
            voice.name.includes("Edge") ||
            voice.name.includes("David")
        ) || maleVoices[0];

      if (preferredVoice) {
        setSelectedVoice(preferredVoice.name);
      }
    };

    if (speechSynthesis.getVoices().length > 0) {
      loadVoices();
    } else {
      speechSynthesis.onvoiceschanged = loadVoices;
    }
  }, []);

  const processTextForSpeech = (text: string): string => {
    return text
      .replace(/\n+/g, ". ")
      .replace(/([.!?])\s*([A-Z])/g, "$1 $2")
      .replace(/([,;:])\s*/g, "$1 ")
      .replace(/\s+/g, " ")
      .replace(/([.!?])\s*$/, "$1")
      .trim();
  };

  const generateAndDownloadAudio = async () => {
    if (!customText.trim()) {
      alert("Please provide text to convert");
      return;
    }

    if (!selectedVoice) {
      alert("No voice selected");
      return;
    }

    setGenerating(true);
    setProgress(10);

    try {
      const processedText = processTextForSpeech(customText);
      const selectedVoiceObj = voices.find(
        (voice) => voice.name === selectedVoice
      );

      if (!selectedVoiceObj) {
        throw new Error("Selected voice not found");
      }

      setProgress(30);

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
          sampleRate: 44100,
        },
      });

      setProgress(50);

      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: "audio/webm;codecs=opus",
      });

      const audioChunks: Blob[] = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunks.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        setProgress(90);

        const audioBlob = new Blob(audioChunks, { type: "audio/webm" });
        const audioUrl = URL.createObjectURL(audioBlob);

        const downloadLink = document.createElement("a");
        downloadLink.href = audioUrl;
        downloadLink.download = `story-tts-${Date.now()}.webm`;
        document.body.appendChild(downloadLink);
        downloadLink.click();
        document.body.removeChild(downloadLink);

        stream.getTracks().forEach((track) => track.stop());
        URL.revokeObjectURL(audioUrl);

        setProgress(100);
        setTimeout(() => {
          setGenerating(false);
          setProgress(0);
        }, 1000);
      };

      setProgress(70);
      mediaRecorder.start();

      const utterance = new SpeechSynthesisUtterance(processedText);
      utterance.voice = selectedVoiceObj;
      utterance.rate = 0.85;
      utterance.pitch = 0.9;
      utterance.volume = 1;

      utterance.onstart = () => {
        setProgress(80);
      };

      utterance.onend = () => {
        setTimeout(() => {
          mediaRecorder.stop();
        }, 500);
      };

      utterance.onerror = (event) => {
        console.error("Speech synthesis error:", event);
        mediaRecorder.stop();
        stream.getTracks().forEach((track) => track.stop());
        throw new Error("Speech synthesis failed");
      };

      speechSynthesis.speak(utterance);
    } catch (error) {
      console.error("TTS Error:", error);
      alert(
        "Failed to generate audio. Please ensure microphone permissions are granted."
      );
      setGenerating(false);
      setProgress(0);
    }
  };

  const stopGeneration = () => {
    speechSynthesis.cancel();
    setGenerating(false);
    setProgress(0);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">
            Story TTS Generator
          </h1>
          <p className="text-gray-600">
            Convert your stories to natural-sounding speech with AI voices
          </p>
        </div>

        <div className="bg-white rounded-xl shadow-lg p-8">
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Voice
            </label>
            <select
              value={selectedVoice}
              onChange={(e) => setSelectedVoice(e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Choose a voice...</option>
              {voices.map((voice) => (
                <option key={voice.name} value={voice.name}>
                  {voice.name} ({voice.lang})
                </option>
              ))}
            </select>
          </div>

          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Story Text
            </label>
            <textarea
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              placeholder="Paste your story here. The system will automatically handle punctuation and pacing for natural speech..."
              className="w-full h-64 p-4 border border-gray-300 rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              disabled={generating}
            />
            <div className="mt-2 text-sm text-gray-500">
              Characters: {customText.length} | Estimated duration: ~
              {Math.ceil(customText.length / 1000)} minutes
            </div>
          </div>

          {!generating ? (
            <button
              onClick={generateAndDownloadAudio}
              disabled={!customText.trim() || !selectedVoice}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white py-4 rounded-lg font-medium text-lg transition-colors"
            >
              Generate & Download Audio
            </button>
          ) : (
            <div className="space-y-4">
              <button
                onClick={stopGeneration}
                className="w-full bg-red-500 hover:bg-red-600 text-white py-4 rounded-lg font-medium text-lg transition-colors"
              >
                Stop Generation
              </button>

              <div className="bg-gray-50 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">
                    Processing...
                  </span>
                  <span className="text-sm text-gray-500">{progress}%</span>
                </div>

                <div className="w-full bg-gray-200 rounded-full h-3">
                  <div
                    className="bg-blue-600 h-3 rounded-full transition-all duration-300 ease-out"
                    style={{ width: `${progress}%` }}
                  ></div>
                </div>

                <div className="mt-3 text-xs text-gray-500">
                  {progress < 30 && "Initializing speech synthesis..."}
                  {progress >= 30 &&
                    progress < 50 &&
                    "Setting up audio recording..."}
                  {progress >= 50 &&
                    progress < 70 &&
                    "Starting voice generation..."}
                  {progress >= 70 &&
                    progress < 90 &&
                    "Speaking text with AI voice..."}
                  {progress >= 90 &&
                    progress < 100 &&
                    "Finalizing audio file..."}
                  {progress >= 100 && "Complete! Download starting..."}
                </div>
              </div>
            </div>
          )}

          <div className="mt-6 p-4 bg-blue-50 rounded-lg">
            <h3 className="text-sm font-medium text-blue-800 mb-2">
              Tips for better results:
            </h3>
            <ul className="text-xs text-blue-700 space-y-1">
              <li>
                • Use proper punctuation for natural pauses and intonation
              </li>
              <li>• Break long sentences into shorter ones for better flow</li>
              <li>
                • The system automatically optimizes text for speech synthesis
              </li>
              <li>
                • Allow microphone access when prompted for audio recording
              </li>
              <li>
                • Neural and Edge voices provide the most human-like quality
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
