import {
  detectLanguageFromText,
  mockTranslation,
  type TranslationResult,
} from "@/lib/emergency";
import { callOpenAIJson } from "@/lib/openai";

export const runtime = "nodejs";

const translationSchema = {
  name: "awaazsetu_translation",
  schema: {
    type: "object",
    additionalProperties: false,
    properties: {
      translatedText: { type: "string" },
      detectedLanguage: { type: "string" },
      medicalTerminology: {
        type: "array",
        items: { type: "string" },
      },
      responderScript: { type: "string" },
    },
    required: [
      "translatedText",
      "detectedLanguage",
      "medicalTerminology",
      "responderScript",
    ],
  },
};

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    transcript?: string;
    sourceLanguage?: string;
    targetLanguage?: string;
    scenarioId?: string;
  };

  const transcript = body.transcript || "";
  const sourceLanguage =
    body.sourceLanguage === "auto"
      ? detectLanguageFromText(transcript)
      : body.sourceLanguage || "auto";
  const targetLanguage = body.targetLanguage || "en";

  if (!process.env.OPENAI_API_KEY) {
    return Response.json(
      mockTranslation({
        transcript,
        sourceLanguage,
        targetLanguage,
        scenarioId: body.scenarioId,
      }),
    );
  }

  try {
    const result = await callOpenAIJson<TranslationResult>({
      instructions:
        "You are AwaazSetu, an emergency translation assistant. Translate accurately for responders. Preserve names, locations, numbers, symptoms, time references, and negations. Use clear, plain responder language. Include emergency terminology and a short calming script in the target language. Return only JSON.",
      input: {
        transcript,
        sourceLanguage,
        targetLanguage,
      },
      schema: translationSchema,
    });

    return Response.json({ ...result, mock: false } satisfies TranslationResult);
  } catch {
    return Response.json(
      mockTranslation({
        transcript,
        sourceLanguage,
        targetLanguage,
        scenarioId: body.scenarioId,
      }),
    );
  }
}
