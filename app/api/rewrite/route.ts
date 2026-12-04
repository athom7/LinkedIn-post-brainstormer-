import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";
import { getAngle, getSubAngle } from "@/lib/angles";
import {
  DEFAULT_POST_LENGTH,
  MAX_IDEA_LENGTH,
  MAX_VOICE_SAMPLES,
  MAX_VOICE_SAMPLE_LENGTH,
  getPostLength,
} from "@/lib/postOptions";

const DEFAULT_MODEL = "claude-opus-5-5";

// Models that accept server-side refusal fallbacks (`fallbacks: "default"`).
// Other models are called without them.
const MODELS_WITH_FALLBACKS = new Set([
  "claude-opus-5-5",
  "claude-opus-5",
  "claude-sonnet-5-5",
  "claude-fable-5-2",
  "claude-fable-5-1",
]);

const SYSTEM_PROMPT = `You are a LinkedIn post writing assistant. Your job is to rewrite a raw post idea from a given angle while keeping it authentic, professional, and engaging.

Key guidelines:
- Write in the same language as the original idea. If the idea is written in Danish, the post must be in Danish. Never translate it.
- Follow the length instruction in the request.
- Maintain the core message but shift the perspective based on the angle
- Do not invent facts, numbers, names or events that are not in the original idea
- Sound authentic and professional, not corporate or robotic
- Use natural language that sounds like a real person
- Focus on clarity and impact
- Don't use excessive jargon or buzzwords
- Make it feel personal and relatable`;

function buildVoiceInstructions(samples: string[]) {
  const posts = samples.map((sample) => `<post>\n${sample}\n</post>`).join("\n");
  return `<voice_samples>
These are posts the user has written before:
${posts}
</voice_samples>

Write the new post in the user's own voice, as shown in these samples: match their tone, sentence length and rhythm, word choice, how they open and close a post, and how they use line breaks, emojis and hashtags. Where the samples differ from the general guidelines above, follow the samples.

Use the samples only as a style reference. Do not reuse their topics, facts or phrases. Still write in the language of the original idea, and still follow the length instruction, even if the samples are longer or shorter.`;
}

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) ?? {};
  } catch {
    return errorResponse("Invalid request body.", 400);
  }

  const { originalText, angleId, subAngleId, length, voiceSamples } = body;

  if (typeof originalText !== "string" || !originalText.trim()) {
    return errorResponse("Please enter your post idea first.", 400);
  }
  if (originalText.length > MAX_IDEA_LENGTH) {
    return errorResponse(
      `Your idea is too long (max ${MAX_IDEA_LENGTH} characters).`,
      400
    );
  }

  // Prompts are looked up on the server, so the client can only pick from
  // the defined angles instead of sending arbitrary prompts to Claude.
  const angle = typeof angleId === "string" ? getAngle(angleId) : undefined;
  if (!angle) {
    return errorResponse("Unknown angle.", 400);
  }

  let anglePrompt = angle.prompt;
  if (subAngleId != null) {
    const subAngle =
      typeof subAngleId === "string"
        ? getSubAngle(angle.id, subAngleId)
        : undefined;
    if (!subAngle) {
      return errorResponse("Unknown sub-angle.", 400);
    }
    anglePrompt = subAngle.prompt;
  }

  const postLength = getPostLength(length ?? DEFAULT_POST_LENGTH);
  if (!postLength) {
    return errorResponse("Unknown post length.", 400);
  }

  let samples: string[] = [];
  if (voiceSamples != null) {
    if (
      !Array.isArray(voiceSamples) ||
      voiceSamples.length > MAX_VOICE_SAMPLES ||
      voiceSamples.some((sample) => typeof sample !== "string")
    ) {
      return errorResponse("Invalid example posts.", 400);
    }
    if (voiceSamples.some((sample: string) => sample.length > MAX_VOICE_SAMPLE_LENGTH)) {
      return errorResponse(
        `Each example post can be at most ${MAX_VOICE_SAMPLE_LENGTH} characters.`,
        400
      );
    }
    samples = voiceSamples
      .map((sample: string) => sample.trim())
      .filter(Boolean);
  }

  // The fixed instructions come first and the user's own posts after them.
  // Both stay the same while the user tries different angles, so they are
  // cached; only the idea, angle and length in the user message change.
  const system: Anthropic.Beta.BetaTextBlockParam[] = [
    { type: "text", text: SYSTEM_PROMPT },
  ];
  if (samples.length > 0) {
    system.push({
      type: "text",
      text: buildVoiceInstructions(samples),
      cache_control: { type: "ephemeral" },
    });
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    return errorResponse(
      "API key not configured. Add ANTHROPIC_API_KEY to your .env file.",
      500
    );
  }

  const model = process.env.ANTHROPIC_MODEL?.trim() || DEFAULT_MODEL;
  const anthropic = new Anthropic();

  const userPrompt = `Original post idea:
<idea>
${originalText}
</idea>

Angle: ${anglePrompt}

Length: ${postLength.instruction}

Provide ONLY the rewritten post, nothing else. No preamble, no explanation, just the rewritten content.`;

  try {
    const message = await anthropic.beta.messages.create({
      model,
      max_tokens: 16000,
      output_config: { effort: "medium" },
      ...(MODELS_WITH_FALLBACKS.has(model)
        ? {
            betas: ["server-side-fallback-2026-07-01"],
            fallbacks: "default" as const,
          }
        : {}),
      system,
      messages: [{ role: "user", content: userPrompt }],
    });

    if (message.stop_reason === "refusal") {
      return errorResponse(
        "Claude declined to rewrite this idea. Try rephrasing it.",
        422
      );
    }

    // The response can contain thinking blocks before the text, so collect
    // the text blocks instead of reading content[0].
    const rewrittenText = message.content
      .filter((block) => block.type === "text")
      .map((block) => block.text)
      .join("")
      .trim();

    if (!rewrittenText) {
      return errorResponse(
        "Claude returned an empty response. Please try again.",
        502
      );
    }

    return NextResponse.json({ rewrittenText });
  } catch (error) {
    console.error("Error rewriting post:", error);

    if (error instanceof Anthropic.NotFoundError) {
      return errorResponse(
        `The model "${model}" is not available. Set ANTHROPIC_MODEL in .env to a current model.`,
        500
      );
    }
    if (error instanceof Anthropic.AuthenticationError) {
      return errorResponse(
        "The Anthropic API key was rejected. Check ANTHROPIC_API_KEY in .env.",
        500
      );
    }
    if (error instanceof Anthropic.RateLimitError) {
      return errorResponse(
        "Too many requests right now. Wait a moment and try again.",
        429
      );
    }
    if (error instanceof Anthropic.BadRequestError) {
      return errorResponse(`The request was rejected: ${error.message}`, 502);
    }
    if (error instanceof Anthropic.APIConnectionError) {
      return errorResponse(
        "Could not reach the Anthropic API. Check your internet connection.",
        502
      );
    }
    if (error instanceof Anthropic.APIError) {
      return errorResponse(
        `The Anthropic API returned an error (${error.status ?? "unknown"}). Please try again.`,
        502
      );
    }
    return errorResponse("Failed to rewrite post.", 500);
  }
}
