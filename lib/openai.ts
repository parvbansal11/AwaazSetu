const OPENAI_RESPONSES_URL = "https://api.openai.com/v1/responses";

type JsonSchema = {
  name: string;
  schema: Record<string, unknown>;
};

export async function callOpenAIJson<T>({
  instructions,
  input,
  schema,
  maxOutputTokens = 900,
}: {
  instructions: string;
  input: unknown;
  schema: JsonSchema;
  maxOutputTokens?: number;
}): Promise<T> {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is not configured");
  }

  const response = await fetch(OPENAI_RESPONSES_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-5.2",
      instructions,
      input: JSON.stringify(input),
      max_output_tokens: maxOutputTokens,
      text: {
        format: {
          type: "json_schema",
          name: schema.name,
          strict: true,
          schema: schema.schema,
        },
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI request failed with ${response.status}`);
  }

  const payload = (await response.json()) as unknown;
  const outputText = extractOpenAIOutputText(payload);

  return JSON.parse(outputText) as T;
}

function extractOpenAIOutputText(payload: unknown): string {
  if (!payload || typeof payload !== "object") {
    throw new Error("OpenAI response was empty");
  }

  const response = payload as {
    output_text?: unknown;
    output?: unknown;
  };

  if (typeof response.output_text === "string") {
    return response.output_text;
  }

  if (Array.isArray(response.output)) {
    for (const item of response.output) {
      if (!item || typeof item !== "object") {
        continue;
      }

      const message = item as { content?: unknown };
      if (!Array.isArray(message.content)) {
        continue;
      }

      for (const content of message.content) {
        if (!content || typeof content !== "object") {
          continue;
        }

        const block = content as { text?: unknown; type?: unknown };
        if (
          typeof block.text === "string" &&
          (block.type === "output_text" || block.type === "text")
        ) {
          return block.text;
        }
      }
    }
  }

  throw new Error("OpenAI response did not include output text");
}
