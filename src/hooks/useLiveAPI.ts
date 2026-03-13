import { useState, useCallback, useRef } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from "@google/genai";

export interface UseLiveAPIProps {
  apiKey: string;
  systemInstruction?: string;
  onMessage?: (message: LiveServerMessage) => void;
  onInterrupted?: () => void;
  onTranscript?: (text: string, isInterrupted?: boolean) => void;
  tools?: any[]; // Now accepts full tool objects
}

export function useLiveAPI({
  apiKey,
  systemInstruction,
  onMessage,
  onInterrupted,
  onTranscript,
  tools
}: UseLiveAPIProps) {
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const sessionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  
  // Playback state
  const nextStartTimeRef = useRef<number>(0);
  const isInterruptedRef = useRef<boolean>(false);

  const processAudioChunk = useCallback((base64Data: string) => {
    if (!audioContextRef.current || isInterruptedRef.current) return;

    const binaryString = atob(base64Data);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    const pcmData = new Int16Array(bytes.buffer);
    
    // Convert Int16 to Float32
    const float32Data = new Float32Array(pcmData.length);
    for (let i = 0; i < pcmData.length; i++) {
      float32Data[i] = pcmData[i] / 32768.0;
    }

    const buffer = audioContextRef.current.createBuffer(1, float32Data.length, 24000);
    buffer.getChannelData(0).set(float32Data);

    const source = audioContextRef.current.createBufferSource();
    source.buffer = buffer;
    source.connect(audioContextRef.current.destination);

    // Schedule playback
    const currentTime = audioContextRef.current.currentTime;
    const startTime = Math.max(currentTime, nextStartTimeRef.current);
    source.start(startTime);
    
    // Update next start time
    nextStartTimeRef.current = startTime + buffer.duration;
  }, []);

  const startAudioCapture = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 16000,
        } 
      });
      mediaStreamRef.current = stream;

      const audioContext = new AudioContext({ sampleRate: 16000 });
      audioContextRef.current = audioContext;

      const source = audioContext.createMediaStreamSource(stream);
      // Using 1024 for even lower latency
      const processor = audioContext.createScriptProcessor(1024, 1, 1);
      processorRef.current = processor;

      processor.onaudioprocess = (e) => {
        if (!sessionRef.current || isInterruptedRef.current) return;

        const inputData = e.inputBuffer.getChannelData(0);
        const pcmData = new Int16Array(inputData.length);
        for (let i = 0; i < inputData.length; i++) {
          pcmData[i] = Math.max(-1, Math.min(1, inputData[i])) * 32767;
        }

        const buffer = pcmData.buffer;
        const binary = String.fromCharCode.apply(null, new Uint8Array(buffer) as any);
        const base64Data = btoa(binary);

        sessionRef.current.sendRealtimeInput({
          media: { data: base64Data, mimeType: 'audio/pcm;rate=16000' }
        });
      };

      source.connect(processor);
      processor.connect(audioContext.destination);
    } catch (err) {
      console.error("Microphone access denied:", err);
      setError("Microphone access is required for voice chat.");
    }
  };

  const stopAudioCapture = useCallback(() => {
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    nextStartTimeRef.current = 0;
  }, []);

  const connect = useCallback(async () => {
    if (isConnected || isConnecting) return;
    setIsConnecting(true);
    setError(null);
    isInterruptedRef.current = false;

    try {
      // Ensure we have an API key
      const activeKey = apiKey || process.env.GEMINI_API_KEY;
      if (!activeKey) {
        setError("Gemini API Key is missing. Please configure it in the Secrets panel.");
        setIsConnecting(false);
        return;
      }

      const ai = new GoogleGenAI({ apiKey: activeKey });
      
      const session = await ai.live.connect({
        model: "gemini-2.5-flash-native-audio-preview-09-2025",
        callbacks: {
          onopen: () => {
            setIsConnected(true);
            setIsConnecting(false);
            startAudioCapture();
          },
          onmessage: (message: LiveServerMessage) => {
            // Handle audio output
            if (message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data) {
              processAudioChunk(message.serverContent.modelTurn.parts[0].inlineData.data);
            }

            // Handle transcription
            const transcript = message.serverContent?.modelTurn?.parts?.find(p => p.text)?.text;
            if (transcript) {
              onTranscript?.(transcript);
            }

            if (message.serverContent?.interrupted) {
              isInterruptedRef.current = true;
              nextStartTimeRef.current = 0;
              onInterrupted?.();
              onTranscript?.("", true);
              // Reset interruption flag after a short delay
              setTimeout(() => { isInterruptedRef.current = false; }, 100);
            }

            onMessage?.(message);
          },
          onclose: () => {
            setIsConnected(false);
            stopAudioCapture();
          },
          onerror: (err: any) => {
            console.error("Live API Error:", err);
            const errorMessage = err?.message || String(err);
            
            if (errorMessage.includes("Network error") || errorMessage.includes("Requested entity was not found") || errorMessage.includes("404")) {
              setError("Connection failed. This may be due to an invalid API key, an incorrect model name, or network restrictions. Please ensure you have selected a valid Gemini API key from the 'Select API Key' button below if the default key is not working.");
            } else {
              setError(`Connection error: ${errorMessage}`);
            }
            
            setIsConnected(false);
            setIsConnecting(false);
          }
        },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: "Zephyr" } },
          },
          systemInstruction,
          tools: tools,
          outputAudioTranscription: {},
        },
      });

      sessionRef.current = session;
    } catch (err) {
      console.error("Failed to connect:", err);
      setError("Failed to initialize AI session.");
      setIsConnecting(false);
    }
  }, [apiKey, systemInstruction, onMessage, onInterrupted, onTranscript, tools, isConnected, isConnecting, processAudioChunk, stopAudioCapture]);

  const disconnect = useCallback(() => {
    if (sessionRef.current) {
      sessionRef.current.close();
      sessionRef.current = null;
    }
    stopAudioCapture();
    setIsConnected(false);
  }, [stopAudioCapture]);

  const sendToolResponse = useCallback((functionResponses: any[]) => {
    if (sessionRef.current) {
      sessionRef.current.sendToolResponse({ functionResponses });
    }
  }, []);

  return {
    isConnected,
    isConnecting,
    error,
    connect,
    disconnect,
    sendToolResponse
  };
}
