import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { originalText, anglePrompt } = await request.json();

    if (!originalText || !anglePrompt) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "API key not configured" },
        { status: 500 }
      );
    }

    const anthropic = new Anthropic({
      apiKey: apiKey,
    });

    const systemPrompt = `You are a LinkedIn post writing assistant. Your job is to rewrite posts from different angles while keeping them authentic, professional, and engaging.

Key guidelines:
- Keep rewrites to 2-4 sentences (LinkedIn friendly)
- Maintain the core message but shift the perspective based on the angle
- Sound authentic and professional, not corporate or robotic
- Use natural language that sounds like a real person
- Focus on clarity and impact
- Don't use excessive jargon or buzzwords
- Make it feel personal and relatable`;

    const userPrompt = `Original post idea:
${originalText}

${anglePrompt}

Provide ONLY the rewritten post, nothing else. No preamble, no explanation, just the rewritten content.`;

    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1024,
      messages: [
        {
          role: "user",
          content: userPrompt,
        },
      ],
      system: systemPrompt,
    });

    const rewrittenText =
      message.content[0].type === "text" ? message.content[0].text : "";

    return NextResponse.json({ rewrittenText });
  } catch (error) {
    console.error("Error rewriting post:", error);
    return NextResponse.json(
      { error: "Failed to rewrite post" },
      { status: 500 }
    );
  }
}
