import {
  detectLanguageFromText,
  mockTranscription,
  type TranscriptionResult,
} from "@/lib/emergency";
import { getElevenLabsClient } from "@/lib/elevenlabs-server";

export const runtime = "nodejs";

type ElevenLabsWord = {
  text?: string;
  start?: number;
  end?: number;
};

export async function POST(request: Request) {
  const contentType = request.headers.get("content-type") || "";
  let audio: File | null = null;
  let sourceLanguage = "auto";
  let scenarioId: string | null = null;
  let fallbackTranscript = "";

  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    const audioPart = formData.get("audio");

    if (audioPart && typeof audioPart !== "string") {
      audio = audioPart;
    }

    sourceLanguage = String(formData.get("sourceLanguage") || "auto");
    scenarioId = String(formData.get("scenarioId") || "") || null;
  } else {
    const body = (await request.json().catch(() => ({}))) as {
      sourceLanguage?: string;
      scenarioId?: string;
      transcript?: string;
    };

    sourceLanguage = body.sourceLanguage || "auto";
    scenarioId = body.scenarioId || null;
    fallbackTranscript = body.transcript || "";
  }

  const client = getElevenLabsClient();

  if (!client || !audio || audio.size === 0) {
    if (fallbackTranscript) {
      return Response.json({
        transcript: fallbackTranscript,
        detectedLanguage:
          sourceLanguage === "auto"
            ? detectLanguageFromText(fallbackTranscript)
            : sourceLanguage,
        confidence: 0.78,
        provider: "mock",
        mock: true,
      } satisfies TranscriptionResult);
    }

    return Response.json(mockTranscription(scenarioId, sourceLanguage));
  }

  try {
    const startedAt = Date.now();
    const transcription = await client.speechToText.convert(
      {
        file: audio,
        modelId: "scribe_v2",
        languageCode: sourceLanguage === "auto" ? undefined : sourceLanguage,
        tagAudioEvents: true,
        timestampsGranularity: "word",
        diarize: false,
        noVerbatim: false,
        keyterms: [
          "ambulance",
          "heart attack",
          "chest pain",
          "fire",
          "bleeding",
          "lost child",
          "police",
          "hospital",
        ],
      },
      {
        maxRetries: 2,
        timeoutInSeconds: 45,
      },
    );

    const normalized = normalizeScribeResponse(transcription);

    if (!normalized.transcript) {
      return Response.json(mockTranscription(scenarioId, sourceLanguage));
    }

    return Response.json({
      transcript: normalized.transcript,
      detectedLanguage:
        sourceLanguage === "auto"
          ? normalized.detectedLanguage || detectLanguageFromText(normalized.transcript)
          : sourceLanguage,
      confidence: normalized.confidence,
      provider: "elevenlabs",
      latencyMs: Date.now() - startedAt,
      words: normalized.words,
      mock: false,
    } satisfies TranscriptionResult);
  } catch {
    return Response.json(mockTranscription(scenarioId, sourceLanguage));
  }
}

function normalizeScribeResponse(response: unknown): {
  transcript: string;
  detectedLanguage: string;
  confidence: number;
  words: ElevenLabsWord[];
} {
  if (!response || typeof response !== "object") {
    return {
      transcript: "",
      detectedLanguage: "auto",
      confidence: 0,
      words: [],
    };
  }

  if ("transcripts" in response && Array.isArray(response.transcripts)) {
    const transcripts = response.transcripts as Array<{
      text?: string;
      languageCode?: string;
      languageProbability?: number;
      words?: ElevenLabsWord[];
    }>;

    return {
      transcript: transcripts.map((item) => item.text || "").join("\n").trim(),
      detectedLanguage: transcripts[0]?.languageCode || "auto",
      confidence: transcripts[0]?.languageProbability ?? 0.9,
      words: transcripts.flatMap((item) => item.words || []),
    };
  }

  const single = response as {
    text?: string;
    languageCode?: string;
    languageProbability?: number;
    words?: ElevenLabsWord[];
  };

  return {
    transcript: single.text?.trim() || "",
    detectedLanguage: single.languageCode || "auto",
    confidence: single.languageProbability ?? 0.9,
    words: single.words || [],
  };
}
