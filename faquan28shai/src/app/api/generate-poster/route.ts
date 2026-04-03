import { createGeminiClient } from "@/lib/ai/geminiClient";
import { handleGeneratePosterRoute } from "@/lib/generation/handler";

export const maxDuration = 60;

export async function POST(request: Request): Promise<Response> {
  return handleGeneratePosterRoute(request, {
    clientFactory: createGeminiClient,
  });
}
