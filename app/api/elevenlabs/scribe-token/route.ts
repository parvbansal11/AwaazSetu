import { getElevenLabsClient } from "@/lib/elevenlabs-server";

export const runtime = "nodejs";

export async function POST() {
  const client = getElevenLabsClient();

  if (!client) {
    return Response.json({
      token: null,
      mock: true,
      reason: "ELEVENLABS_API_KEY is missing",
    });
  }

  try {
    const startedAt = Date.now();
    const token = await client.tokens.singleUse.create("realtime_scribe", {
      maxRetries: 2,
      timeoutInSeconds: 20,
    });

    return Response.json({
      token: token.token,
      mock: false,
      latencyMs: Date.now() - startedAt,
      modelId: "scribe_v2_realtime",
    });
  } catch (error) {
    return Response.json({
      token: null,
      mock: true,
      reason:
        error instanceof Error
          ? error.message
          : "Unable to create ElevenLabs realtime Scribe token",
    });
  }
}
