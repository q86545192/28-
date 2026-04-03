import { createGeminiClient } from "@/lib/ai/geminiClient";
import { handleCopywritingRoute } from "@/lib/copywriting/handler";
import type { CopywritingClient } from "@/lib/copywriting/service";

export async function POST(request: Request): Promise<Response> {
  return handleCopywritingRoute(request, {
    clientFactory: () => createGeminiClient() as unknown as CopywritingClient,
  });
}
