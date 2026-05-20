import "server-only";

import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";
import {
  ELEVENLABS_REALTIME_STT_ENDPOINT,
  ELEVENLABS_TTS_STREAM_ENDPOINT,
  getEmergencyVoicePreset,
  type LatencyMode,
  type VoiceDiagnosticPayload,
} from "@/lib/elevenlabs";

export function getElevenLabsClient() {
  const apiKey = process.env.ELEVENLABS_API_KEY;

  if (!apiKey) {
    return null;
  }

  return new ElevenLabsClient({
    apiKey,
    maxRetries: 2,
    timeoutInSeconds: 45,
  });
}

export function hasElevenLabsApiKey() {
  return Boolean(process.env.ELEVENLABS_API_KEY);
}

export function getVoiceDiagnostics(): VoiceDiagnosticPayload {
  const configured = hasElevenLabsApiKey();

  return {
    configured,
    ttsConfigured: configured,
    sttConfigured: configured,
    conversationalConfigured: configured,
    ttsModel: "eleven_flash_v2_5",
    sttModel: "scribe_v2",
    streamingEndpoint: ELEVENLABS_TTS_STREAM_ENDPOINT,
    realtimeSttEndpoint: ELEVENLABS_REALTIME_STT_ENDPOINT,
    sdkPackages: ["@elevenlabs/elevenlabs-js", "@elevenlabs/react"],
    attribution: "Powered by ElevenLabs Voice AI",
  };
}

export function getOptimizedTtsSettings({
  presetId,
  severity,
  latencyMode,
}: {
  presetId?: string | null;
  severity?: string | null;
  latencyMode?: LatencyMode;
}) {
  const preset = getEmergencyVoicePreset(presetId);
  const critical = severity === "Critical";

  return {
    voiceId: process.env.ELEVENLABS_VOICE_ID || preset.voiceId,
    modelId:
      latencyMode === "balanced" ? "eleven_multilingual_v2" : preset.modelId,
    voiceSettings: {
      ...preset.settings,
      stability: critical
        ? Math.max(0.62, preset.settings.stability - 0.08)
        : preset.settings.stability,
      style: critical
        ? Math.min(0.24, preset.settings.style + 0.08)
        : preset.settings.style,
      speed: critical
        ? Math.min(1.05, preset.settings.speed + 0.03)
        : preset.settings.speed,
      useSpeakerBoost: latencyMode === "balanced",
    },
    preset,
    outputFormat:
      latencyMode === "balanced" ? "mp3_44100_128" : "mp3_22050_32",
    optimizeStreamingLatency: latencyMode === "balanced" ? 1 : 3,
  } as const;
}
