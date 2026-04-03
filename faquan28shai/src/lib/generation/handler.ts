import { GeminiConfigError } from "../ai/geminiClient.ts";
import { composePoster as defaultComposePoster } from "./compose.ts";
import {
  GenerationConfigError,
  GenerationInputError,
  GenerationUpstreamError,
  generatePoster,
  parseGenerationRequest,
  type GenerationClient,
} from "./service.ts";

type ComposePosterFn = typeof defaultComposePoster;

export type RouteDependencies = {
  clientFactory: () => GenerationClient;
  composePosterImpl?: ComposePosterFn;
};

function jsonResponse(body: unknown, status = 200): Response {
  return Response.json(body, { status });
}

async function parseJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new GenerationInputError("Request body must be valid JSON.");
  }
}

function createErrorResponse(error: unknown): Response {
  if (error instanceof GenerationInputError) {
    return jsonResponse({ error: error.message }, 400);
  }

  if (error instanceof GeminiConfigError || error instanceof GenerationConfigError) {
    return jsonResponse({ error: error.message }, 500);
  }

  if (error instanceof GenerationUpstreamError) {
    return jsonResponse({ error: error.message }, 502);
  }

  return jsonResponse({ error: "Unexpected generation error." }, 500);
}

export async function handleGeneratePosterRoute(
  request: Request,
  dependencies: RouteDependencies,
): Promise<Response> {
  try {
    const body = await parseJsonBody(request);
    const input = parseGenerationRequest(body);
    const client = dependencies.clientFactory();
    const { sceneId, backgroundBase64, analysis } = await generatePoster(client, input);
    const compose = dependencies.composePosterImpl ?? defaultComposePoster;
    const posterBase64 = await compose(backgroundBase64, input.imageBase64, analysis, {
      contact: input.contact,
    });

    return jsonResponse({
      sceneId,
      posterBase64,
      analysis,
    });
  } catch (error) {
    return createErrorResponse(error);
  }
}
