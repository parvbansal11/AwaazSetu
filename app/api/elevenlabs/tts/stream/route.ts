import {
  getElevenLabsLanguagePreset,
  type LatencyMode,
} from "@/lib/elevenlabs";
import {
  getElevenLabsClient,
  getOptimizedTtsSettings,
} from "@/lib/elevenlabs-server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    text?: string;
    targetLanguage?: string;
    voicePreset?: string;
    severity?: string;
    latencyMode?: LatencyMode;
  };

  const text = (body.text || "").slice(0, 4000);
  const client = getElevenLabsClient();

  if (!client || !text) {
    return Response.json({
      provider: "browser",
      mock: true,
      reason: !client
        ? "ELEVENLABS_API_KEY is missing"
        : "No text was provided for voice generation",
    });
  }

  const startedAt = Date.now();
  const ttsSettings = getOptimizedTtsSettings({
    presetId: body.voicePreset,
    severity: body.severity,
    latencyMode: body.latencyMode || "ultra",
  });
  const language = getElevenLabsLanguagePreset(body.targetLanguage);

  try {
    const audioStream = await client.textToSpeech.stream(
      ttsSettings.voiceId,
      {
        text,
        modelId: ttsSettings.modelId,
        outputFormat: ttsSettings.outputFormat,
        optimizeStreamingLatency: ttsSettings.optimizeStreamingLatency,
        languageCode: language.languageCode,
        voiceSettings: ttsSettings.voiceSettings,
        applyTextNormalization: "auto",
      },
      {
        maxRetries: 2,
        timeoutInSeconds: 45,
      },
    );

    return new Response(audioStream, {
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "no-store",
        "X-AwaazSetu-Provider": "elevenlabs",
        "X-AwaazSetu-Mock": "false",
        "X-AwaazSetu-Streaming": "true",
        "X-AwaazSetu-Latency-Ms": String(Date.now() - startedAt),
        "X-AwaazSetu-Voice": ttsSettings.preset.name,
        "X-AwaazSetu-Model": ttsSettings.modelId,
        "X-AwaazSetu-Attribution": "Powered by ElevenLabs Voice AI",
      },
    });
  } catch (error) {
    return Response.json({
      provider: "browser",
      mock: true,
      reason:
        error instanceof Error
          ? error.message
          : "ElevenLabs streaming TTS failed",
      latencyMs: Date.now() - startedAt,
    });
  }
}
