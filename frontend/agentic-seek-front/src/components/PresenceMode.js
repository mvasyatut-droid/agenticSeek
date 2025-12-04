import React, { useState, useRef, useEffect, useCallback } from "react";
import "./PresenceMode.css";

/**
 * PresenceMode component provides real-time audio capture and legal tips generation.
 * It uses the Web Audio API for microphone access and displays waveform visualization.
 */
export const PresenceMode = ({ isActive, onToggle }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [tips, setTips] = useState([]);
  const [audioLevel, setAudioLevel] = useState(0);
  const [error, setError] = useState(null);

  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const animationFrameRef = useRef(null);
  const canvasRef = useRef(null);
  const transcriptionIntervalRef = useRef(null);

  // Generate legal tips (mock implementation)
  const generateLegalTip = useCallback(() => {
    const mockTips = [
      {
        id: Date.now(),
        text: "Consider documenting all agreements in writing for legal protection.",
        category: "Contract Law",
      },
      {
        id: Date.now() + 1,
        text: "Under Article 420 of the Civil Code, contracts must meet certain validity requirements.",
        category: "Civil Code",
      },
      {
        id: Date.now() + 2,
        text: "Always verify the authority of the signing party in business transactions.",
        category: "Business Law",
      },
      {
        id: Date.now() + 3,
        text: "Keep copies of all correspondence as potential evidence.",
        category: "Evidence",
      },
    ];

    const randomTip = mockTips[Math.floor(Math.random() * mockTips.length)];
    // Keep maximum 5 tips total (new tip + 4 most recent)
    setTips((prev) => [randomTip, ...prev.slice(0, 4)]);
  }, []);

  // Cleanup audio resources
  const cleanupAudio = useCallback(() => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (audioContextRef.current && typeof audioContextRef.current.close === 'function') {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    if (transcriptionIntervalRef.current) {
      clearInterval(transcriptionIntervalRef.current);
      transcriptionIntervalRef.current = null;
    }
  }, []);

  // Draw waveform visualization
  const drawWaveform = useCallback(() => {
    if (!analyserRef.current || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const canvasCtx = canvas.getContext("2d");
    const analyser = analyserRef.current;
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const draw = () => {
      if (!analyserRef.current) return;

      animationFrameRef.current = requestAnimationFrame(draw);

      analyser.getByteFrequencyData(dataArray);

      // Calculate average audio level
      const average =
        dataArray.reduce((sum, value) => sum + value, 0) / bufferLength;
      setAudioLevel(average / 255);

      // Clear canvas
      canvasCtx.fillStyle = getComputedStyle(
        document.documentElement
      ).getPropertyValue("--muted");
      canvasCtx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw waveform bars
      const barWidth = (canvas.width / bufferLength) * 2.5;
      let barHeight;
      let x = 0;

      for (let i = 0; i < bufferLength; i++) {
        barHeight = (dataArray[i] / 255) * canvas.height;

        const gradient = canvasCtx.createLinearGradient(
          0,
          canvas.height - barHeight,
          0,
          canvas.height
        );
        gradient.addColorStop(0, "#22c55e");
        gradient.addColorStop(1, "#16a34a");

        canvasCtx.fillStyle = gradient;
        canvasCtx.fillRect(
          x,
          canvas.height - barHeight,
          barWidth - 1,
          barHeight
        );

        x += barWidth;
      }
    };

    draw();
  }, []);

  // Simulate voice transcription (mock implementation)
  const startTranscriptionSimulation = useCallback(() => {
    const mockPhrases = [
      "Reviewing your question about property rights...",
      "Analyzing contract terms...",
      "Checking applicable legislation...",
    ];

    let phraseIndex = 0;

    transcriptionIntervalRef.current = setInterval(() => {
      setTranscript(mockPhrases[phraseIndex % mockPhrases.length]);
      phraseIndex++;

      // Generate mock legal tips
      generateLegalTip();
    }, 3000);
  }, [generateLegalTip]);

  // Initialize audio capture
  const startAudioCapture = useCallback(async () => {
    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const audioContext = new (window.AudioContext ||
        window.webkitAudioContext)();
      audioContextRef.current = audioContext;

      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      analyserRef.current = analyser;

      const source = audioContext.createMediaStreamSource(stream);
      source.connect(analyser);

      setIsRecording(true);
      drawWaveform();

      // Simulate voice transcription processing
      startTranscriptionSimulation();
    } catch (err) {
      console.error("Error accessing microphone:", err);
      setError("Unable to access microphone. Please check permissions.");
    }
  }, [drawWaveform, startTranscriptionSimulation]);

  // Stop audio capture
  const stopAudioCapture = useCallback(() => {
    cleanupAudio();
    setIsRecording(false);
    setAudioLevel(0);
  }, [cleanupAudio]);

  // Handle toggle
  const handleToggle = useCallback(() => {
    const newRecordingState = !isRecording;
    if (isRecording) {
      stopAudioCapture();
    } else {
      startAudioCapture();
    }
    onToggle?.(newRecordingState);
  }, [isRecording, stopAudioCapture, startAudioCapture, onToggle]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      cleanupAudio();
    };
  }, [cleanupAudio]);

  // Handle isActive prop changes
  useEffect(() => {
    if (!isActive && isRecording) {
      stopAudioCapture();
    }
  }, [isActive, isRecording, stopAudioCapture]);

  if (!isActive) return null;

  return (
    <div className="presence-mode">
      <div className="presence-mode-header">
        <h3>
          <span className="presence-icon">🎙️</span>
          Presence Mode
        </h3>
        <button
          className={`mic-toggle ${isRecording ? "active" : ""}`}
          onClick={handleToggle}
          aria-label={isRecording ? "Stop recording" : "Start recording"}
        >
          {isRecording ? (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <rect
                x="6"
                y="6"
                width="12"
                height="12"
                fill="currentColor"
                rx="2"
              />
            </svg>
          ) : (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"
                stroke="currentColor"
                strokeWidth="2"
                fill="none"
              />
              <path
                d="M19 10v2a7 7 0 0 1-14 0v-2"
                stroke="currentColor"
                strokeWidth="2"
                fill="none"
              />
              <line
                x1="12"
                y1="19"
                x2="12"
                y2="23"
                stroke="currentColor"
                strokeWidth="2"
              />
              <line
                x1="8"
                y1="23"
                x2="16"
                y2="23"
                stroke="currentColor"
                strokeWidth="2"
              />
            </svg>
          )}
        </button>
      </div>

      {error && <div className="presence-error">{error}</div>}

      <div className="audio-visualization">
        <canvas
          ref={canvasRef}
          width={300}
          height={80}
          className="waveform-canvas"
        />
        <div className="audio-level">
          <div
            className="audio-level-bar"
            style={{
              width: `${audioLevel * 100}%`,
              backgroundColor: isRecording ? "#22c55e" : "var(--muted)",
            }}
          />
        </div>
      </div>

      {transcript && (
        <div className="transcript-panel">
          <p className="transcript-label">Transcription:</p>
          <p className="transcript-text">{transcript}</p>
        </div>
      )}

      <div className="tips-panel">
        <h4>Real-time Legal Tips</h4>
        <div className="tips-list">
          {tips.length === 0 ? (
            <p className="tips-placeholder">
              Start recording to receive legal guidance...
            </p>
          ) : (
            tips.map((tip, index) => (
              <div
                key={tip.id}
                className={`tip-card ${index === 0 ? "tip-card-new" : ""}`}
              >
                <span className="tip-category">{tip.category}</span>
                <p className="tip-text">{tip.text}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default PresenceMode;
