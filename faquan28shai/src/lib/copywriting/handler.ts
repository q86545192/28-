import { GeminiConfigError } from "../ai/geminiClient.ts";

import {
  CopywritingConfigError,
  CopywritingInputError,
  CopywritingUpstreamError,
  generateCopywriting,
  parseCopywritingRequest,
  type CopywritingClient,
} from "./service.ts";

type RouteDependencies = {
  clientFactory: () => CopywritingClient;
};

function jsonResponse(body: unknown, status = 200): Response {
  return Response.json(body, { status });
}

async function parseJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new CopywritingInputError("Request body must be valid JSON.");
  }
}

function createErrorResponse(error: unknown): Response {
  if (error instanceof CopywritingInputError) {
    return jsonResponse({ error: error.message }, 400);
  }

  if (error instanceof GeminiConfigError || error instanceof CopywritingConfigError) {
    return jsonResponse({ error: error.message }, 500);
  }

  if (error instanceof CopywritingUpstreamError) {
    return jsonResponse({ error: error.message }, 502);
  }

  return jsonResponse({ error: "Unexpected copywriting error." }, 500);
}

export async function handleCopywritingRoute(
  request: Request,
  dependencies: RouteDependencies,
): Promise<Response> {
  try {
    const body = await parseJsonBody(request);
    const input = parseCopywritingRequest(body);
    const client = dependencies.clientFactory();
    const payload = await generateCopywriting(client, input);

    return jsonResponse(payload);
  } catch (error) {
    return createErrorResponse(error);
  }
}
