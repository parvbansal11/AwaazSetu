import { getVoiceDiagnostics } from "@/lib/elevenlabs-server";

export const runtime = "nodejs";

export async function GET() {
  return Response.json(getVoiceDiagnostics(), {
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
