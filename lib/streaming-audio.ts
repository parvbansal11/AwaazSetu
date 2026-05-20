import type { EmergencyVoiceId, LatencyMode } from "@/lib/elevenlabs";

export type StreamingSpeechResult = {
  provider: "elevenlabs" | "browser";
  mock: boolean;
  streaming: boolean;
  voiceName: string;
  model?: string;
  latencyMs?: number;
  firstAudioMs?: number;
  retries: number;
  reason?: string;
};

export async function playElevenLabsStreamingSpeech({
  text,
  targetLanguage,
  severity,
  voicePreset,
  latencyMode = "ultra",
  maxRetries = 1,
}: {
  text: string;
  targetLanguage: string;
  severity?: string;
  voicePreset: EmergencyVoiceId;
  latencyMode?: LatencyMode;
  maxRetries?: number;
}): Promise<StreamingSpeechResult> {
  let lastReason = "";

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    const startedAt = performance.now();

    try {
      const response = await fetch("/api/elevenlabs/tts/stream", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "audio/mpeg, application/json",
        },
        body: JSON.stringify({
          text,
          targetLanguage,
          severity,
          voicePreset,
          latencyMode,
        }),
      });

      const contentType = response.headers.get("content-type") || "";

      if (!response.ok || contentType.includes("application/json")) {
        const payload = (await response.json().catch(() => ({}))) as {
          reason?: string;
          latencyMs?: number;
        };
        lastReason = payload.reason || `Voice request failed with ${response.status}`;

        if (attempt < maxRetries) {
          continue;
        }

        return {
          provider: "browser",
          mock: true,
          streaming: false,
          voiceName: "Browser emergency voice",
          latencyMs: payload.latencyMs,
          retries: attempt,
          reason: lastReason,
        };
      }

      const firstAudioMs = await playStreamingResponse(response, startedAt);

      return {
        provider: "elevenlabs",
        mock: false,
        streaming: true,
        voiceName:
          response.headers.get("X-AwaazSetu-Voice") ||
          "ElevenLabs emergency operator",
        model: response.headers.get("X-AwaazSetu-Model") || undefined,
        latencyMs: Number(response.headers.get("X-AwaazSetu-Latency-Ms")) || 0,
        firstAudioMs,
        retries: attempt,
      };
    } catch (error) {
      lastReason =
        error instanceof Error ? error.message : "ElevenLabs stream failed";

      if (attempt >= maxRetries) {
        return {
          provider: "browser",
          mock: true,
          streaming: false,
          voiceName: "Browser emergency voice",
          retries: attempt,
          reason: lastReason,
        };
      }
    }
  }

  return {
    provider: "browser",
    mock: true,
    streaming: false,
    voiceName: "Browser emergency voice",
    retries: maxRetries,
    reason: lastReason || "ElevenLabs stream unavailable",
  };
}

async function playStreamingResponse(
  response: Response,
  startedAt: number,
): Promise<number> {
  if (
    !response.body ||
    !("MediaSource" in window) ||
    !MediaSource.isTypeSupported("audio/mpeg")
  ) {
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    const firstAudioMs = Math.round(performance.now() - startedAt);
    await audio.play();
    audio.addEventListener(
      "ended",
      () => {
        URL.revokeObjectURL(url);
      },
      { once: true },
    );
    return firstAudioMs;
  }

  const mediaSource = new MediaSource();
  const objectUrl = URL.createObjectURL(mediaSource);
  const audio = new Audio(objectUrl);
  let firstAudioMs = 0;
  let playbackStarted = false;

  await new Promise<void>((resolve, reject) => {
    mediaSource.addEventListener(
      "sourceopen",
      () => {
        const sourceBuffer = mediaSource.addSourceBuffer("audio/mpeg");
        const reader = response.body?.getReader();

        if (!reader) {
          reject(new Error("Audio stream is unavailable"));
          return;
        }

        const pump = async () => {
          try {
            for (;;) {
              const { done, value } = await reader.read();

              if (done) {
                await waitForSourceBuffer(sourceBuffer);

                if (mediaSource.readyState === "open") {
                  mediaSource.endOfStream();
                }

                resolve();
                return;
              }

              if (value && value.byteLength > 0) {
                if (!firstAudioMs) {
                  firstAudioMs = Math.round(performance.now() - startedAt);
                }

                await appendChunk(sourceBuffer, value);

                if (!playbackStarted) {
                  playbackStarted = true;
                  void audio.play().catch(() => undefined);
                }
              }
            }
          } catch (error) {
            reject(error);
          }
        };

        void pump();
      },
      { once: true },
    );
  });

  audio.addEventListener(
    "ended",
    () => {
      URL.revokeObjectURL(objectUrl);
    },
    { once: true },
  );

  return firstAudioMs || Math.round(performance.now() - startedAt);
}

async function appendChunk(sourceBuffer: SourceBuffer, chunk: Uint8Array) {
  await waitForSourceBuffer(sourceBuffer);

  await new Promise<void>((resolve, reject) => {
    const onUpdateEnd = () => {
      cleanup();
      resolve();
    };
    const onError = () => {
      cleanup();
      reject(new Error("Audio stream append failed"));
    };
    const cleanup = () => {
      sourceBuffer.removeEventListener("updateend", onUpdateEnd);
      sourceBuffer.removeEventListener("error", onError);
    };
    const buffer = new ArrayBuffer(chunk.byteLength);
    new Uint8Array(buffer).set(chunk);

    sourceBuffer.addEventListener("updateend", onUpdateEnd);
    sourceBuffer.addEventListener("error", onError);
    sourceBuffer.appendBuffer(buffer);
  });
}

async function waitForSourceBuffer(sourceBuffer: SourceBuffer) {
  if (!sourceBuffer.updating) {
    return;
  }

  await new Promise<void>((resolve) => {
    sourceBuffer.addEventListener("updateend", () => resolve(), {
      once: true,
    });
  });
}
