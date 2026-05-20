export type EmergencyVoiceId =
  | "calm-female"
  | "calm-male"
  | "medical-dispatch"
  | "fire-rescue"
  | "police-operator";

export type LatencyMode = "ultra" | "balanced";

export type ElevenLabsVoicePreset = {
  id: EmergencyVoiceId;
  name: string;
  role: string;
  voiceId: string;
  modelId: "eleven_flash_v2_5" | "eleven_multilingual_v2";
  settings: {
    stability: number;
    similarityBoost: number;
    style: number;
    speed: number;
    useSpeakerBoost: boolean;
  };
};

export type ElevenLabsLanguagePreset = {
  code: string;
  label: string;
  languageCode?: string;
};

export type VoiceDiagnosticPayload = {
  configured: boolean;
  ttsConfigured: boolean;
  sttConfigured: boolean;
  conversationalConfigured: boolean;
  ttsModel: string;
  sttModel: string;
  streamingEndpoint: string;
  realtimeSttEndpoint: string;
  sdkPackages: string[];
  attribution: string;
};

export const ELEVENLABS_TTS_STREAM_ENDPOINT =
  "https://api.elevenlabs.io/v1/text-to-speech/{voice_id}/stream";
export const ELEVENLABS_STT_ENDPOINT =
  "https://api.elevenlabs.io/v1/speech-to-text";
export const ELEVENLABS_REALTIME_STT_ENDPOINT =
  "wss://api.elevenlabs.io/v1/speech-to-text/realtime";

export const emergencyVoicePresets: ElevenLabsVoicePreset[] = [
  {
    id: "calm-female",
    name: "Calm Female",
    role: "Gentle reassurance for patient-facing responses",
    voiceId: "EXAVITQu4vr4xnSDxMaL",
    modelId: "eleven_flash_v2_5",
    settings: {
      stability: 0.78,
      similarityBoost: 0.78,
      style: 0.08,
      speed: 0.95,
      useSpeakerBoost: false,
    },
  },
  {
    id: "calm-male",
    name: "Calm Male",
    role: "Steady public-service operator voice",
    voiceId: "ErXwobaYiN019PkySvjV",
    modelId: "eleven_flash_v2_5",
    settings: {
      stability: 0.75,
      similarityBoost: 0.76,
      style: 0.06,
      speed: 0.97,
      useSpeakerBoost: false,
    },
  },
  {
    id: "medical-dispatch",
    name: "Medical Dispatch",
    role: "Clinical, concise hospital handoff voice",
    voiceId: "21m00Tcm4TlvDq8ikWAM",
    modelId: "eleven_flash_v2_5",
    settings: {
      stability: 0.82,
      similarityBoost: 0.8,
      style: 0.04,
      speed: 0.98,
      useSpeakerBoost: false,
    },
  },
  {
    id: "fire-rescue",
    name: "Fire Rescue",
    role: "Firm evacuation and disaster-response commands",
    voiceId: "VR6AewLTigWG4xSOukaG",
    modelId: "eleven_flash_v2_5",
    settings: {
      stability: 0.68,
      similarityBoost: 0.78,
      style: 0.16,
      speed: 1.02,
      useSpeakerBoost: false,
    },
  },
  {
    id: "police-operator",
    name: "Police Operator",
    role: "Clear public safety and crowd-control voice",
    voiceId: "pNInz6obpgDQGcFmaJgB",
    modelId: "eleven_flash_v2_5",
    settings: {
      stability: 0.74,
      similarityBoost: 0.76,
      style: 0.1,
      speed: 0.99,
      useSpeakerBoost: false,
    },
  },
];

export const elevenLabsLanguagePresets: ElevenLabsLanguagePreset[] = [
  { code: "auto", label: "Auto multilingual", languageCode: undefined },
  { code: "en", label: "English", languageCode: "en" },
  { code: "hi", label: "Hindi", languageCode: "hi" },
  { code: "es", label: "Spanish", languageCode: "es" },
  { code: "bn", label: "Bengali", languageCode: "bn" },
  { code: "ta", label: "Tamil", languageCode: "ta" },
  { code: "mr", label: "Marathi", languageCode: "mr" },
  { code: "ar", label: "Arabic", languageCode: "ar" },
  { code: "fr", label: "French", languageCode: "fr" },
];

export function getEmergencyVoicePreset(
  presetId?: string | null,
): ElevenLabsVoicePreset {
  return (
    emergencyVoicePresets.find((preset) => preset.id === presetId) ??
    emergencyVoicePresets[2]
  );
}

export function getElevenLabsLanguagePreset(
  code?: string | null,
): ElevenLabsLanguagePreset {
  return (
    elevenLabsLanguagePresets.find((preset) => preset.code === code) ??
    elevenLabsLanguagePresets[0]
  );
}
