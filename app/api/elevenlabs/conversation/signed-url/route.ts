import { getEmergencyVoicePreset } from "@/lib/elevenlabs";
import { getElevenLabsClient } from "@/lib/elevenlabs-server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    agentId?: string;
    voicePreset?: string;
    language?: string;
  };

  const client = getElevenLabsClient();
  const agentId = body.agentId || process.env.ELEVENLABS_AGENT_ID || "";

  if (!client || !agentId) {
    return Response.json({
      signedUrl: null,
      agentId: agentId || null,
      mock: true,
      reason: !client
        ? "ELEVENLABS_API_KEY is missing"
        : "Add an ElevenLabs Agent ID to start a live Conversational AI session",
    });
  }

  try {
    const startedAt = Date.now();
    const signed = await client.conversationalAi.conversations.getSignedUrl(
      {
        agentId,
        includeConversationId: true,
      },
      {
        maxRetries: 2,
        timeoutInSeconds: 20,
      },
    );

    return Response.json({
      signedUrl: signed.signedUrl,
      agentId,
      mock: false,
      latencyMs: Date.now() - startedAt,
      voicePreset: getEmergencyVoicePreset(body.voicePreset).name,
      language: body.language || "auto",
    });
  } catch (error) {
    return Response.json({
      signedUrl: null,
      agentId,
      mock: true,
      reason:
        error instanceof Error
          ? error.message
          : "Unable to create ElevenLabs signed conversation URL",
    });
  }
}
