import { Buffer } from "node:buffer";
import {
  getElevenLabsLanguagePreset,
  type LatencyMode,
} from "@/lib/elevenlabs";
import {
  getElevenLabsClient,
  getOptimizedTtsSettings,
} from "@/lib/elevenlabs-server";

export const runtime = "nodejs";

type SpeakResult = {
  audioUrl: string | null;
  provider: "elevenlabs" | "browser";
  voiceName: string;
  latencyMs?: number;
  streaming: boolean;
  mock: boolean;
};

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    text?: string;
    targetLanguage?: string;
    severity?: string;
    voicePreset?: string;
    latencyMode?: LatencyMode;
  };

  const text = (body.text || "").slice(0, 2800);
  const client = getElevenLabsClient();

  if (!client || !text) {
    return Response.json({
      audioUrl: null,
      provider: "browser",
      voiceName: "Browser emergency voice",
      streaming: false,
      mock: true,
    } satisfies SpeakResult);
  }

  try {
    const startedAt = Date.now();
    const ttsSettings = getOptimizedTtsSettings({
      presetId: body.voicePreset,
      severity: body.severity,
      latencyMode: body.latencyMode || "balanced",
    });
    const language = getElevenLabsLanguagePreset(body.targetLanguage);
    const audio = await client.textToSpeech.convert(
      ttsSettings.voiceId,
      {
        text,
        modelId: ttsSettings.modelId,
        outputFormat: "mp3_44100_128",
        languageCode: language.languageCode,
        voiceSettings: ttsSettings.voiceSettings,
      },
      {
        maxRetries: 2,
        timeoutInSeconds: 45,
      },
    );
    const audioBuffer = await new Response(audio).arrayBuffer();
    const base64 = Buffer.from(audioBuffer).toString("base64");

    return Response.json({
      audioUrl: `data:audio/mpeg;base64,${base64}`,
      provider: "elevenlabs",
      voiceName: ttsSettings.preset.name,
      latencyMs: Date.now() - startedAt,
      streaming: false,
      mock: false,
    } satisfies SpeakResult);
  } catch {
    return Response.json({
      audioUrl: null,
      provider: "browser",
      voiceName: "Browser emergency voice",
      streaming: false,
      mock: true,
    } satisfies SpeakResult);
  }
}
