import { mockTriage, type TriageResult } from "@/lib/emergency";
import { callOpenAIJson } from "@/lib/openai";

export const runtime = "nodejs";

const triageSchema = {
  name: "awaazsetu_triage",
  schema: {
    type: "object",
    additionalProperties: false,
    properties: {
      severity: {
        type: "string",
        enum: ["Low", "Medium", "Critical"],
      },
      confidence: {
        type: "number",
        minimum: 0,
        maximum: 1,
      },
      emotion: { type: "string" },
      summary: { type: "string" },
      suggestions: {
        type: "array",
        items: { type: "string" },
      },
      checklist: {
        type: "array",
        items: { type: "string" },
      },
      tags: {
        type: "array",
        items: { type: "string" },
      },
      recommendedHandoff: { type: "string" },
    },
    required: [
      "severity",
      "confidence",
      "emotion",
      "summary",
      "suggestions",
      "checklist",
      "tags",
      "recommendedHandoff",
    ],
  },
};

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    transcript?: string;
    translation?: string;
    scenarioId?: string;
  };

  if (!process.env.OPENAI_API_KEY) {
    return Response.json(
      mockTriage({
        transcript: body.transcript,
        translation: body.translation,
        scenarioId: body.scenarioId,
      }),
    );
  }

  try {
    const result = await callOpenAIJson<TriageResult>({
      instructions:
        "You are an emergency response triage assistant for hospitals, ambulances, disaster relief, police, and public services. Classify urgency from the caller's words and emotion. Be conservative: life threats, active fire, entrapment, unconsciousness, severe bleeding, chest pain, or breathing trouble are Critical. Missing child, unstable panic, non-life-threatening injury, or public safety risk is Medium. Minor stable requests are Low. This is not a diagnosis. Return concise responder-ready JSON.",
      input: {
        transcript: body.transcript || "",
        translation: body.translation || "",
      },
      schema: triageSchema,
    });

    return Response.json({ ...result, mock: false } satisfies TriageResult);
  } catch {
    return Response.json(
      mockTriage({
        transcript: body.transcript,
        translation: body.translation,
        scenarioId: body.scenarioId,
      }),
    );
  }
}
