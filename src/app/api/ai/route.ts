import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getRuntimeEnv } from "@/lib/env";

// Simple in-memory sliding-window rate limiter (15 requests / 60s per user/IP)
const rateMap = new Map<string, number[]>();
const WINDOW_MS = 60_000;
const MAX_REQUESTS = 15;

function checkRateLimit(key: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const timestamps = (rateMap.get(key) || []).filter((t) => now - t < WINDOW_MS);
  if (timestamps.length >= MAX_REQUESTS) {
    const oldest = timestamps[0];
    const retryAfterSec = Math.max(1, Math.ceil((WINDOW_MS - (now - oldest)) / 1000));
    rateMap.set(key, timestamps);
    return { allowed: false, retryAfterSec };
  }
  timestamps.push(now);
  rateMap.set(key, timestamps);
  return { allowed: true, retryAfterSec: 0 };
}

export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json(
      { error: "Sign in required to use Gemini AI features." },
      { status: 401 }
    );
  }

  const { allowed, retryAfterSec } = checkRateLimit(userId);
  if (!allowed) {
    return NextResponse.json(
      {
        error: `Rate limit exceeded. Please wait ${retryAfterSec}s before trying again.`,
      },
      { status: 429 }
    );
  }

  const apiKey = getRuntimeEnv("GEMINI_API_KEY");
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "GEMINI_API_KEY is not configured in .env. Add your free Gemini API key to use AI features.",
      },
      { status: 503 }
    );
  }

  const body = await req.json();
  const action = String(body.action || "highlights");
  const content = String(body.content || "");
  const prompt = String(body.prompt || "");
  const title = String(body.title || "Untitled");

  let systemInstruction =
    "You are an expert writing and knowledge-organization assistant inside Paperstack.";
  let userPrompt = "";

  if (action === "highlights") {
    userPrompt = `Analyze the following note titled "${title}" and produce:\n1. **Key Highlights** (3-5 crisp bullet points)\n2. **Action Items / Takeaways** (if any)\n3. **Suggested Tags** (3 short tags)\n\nNote content:\n${content.slice(0, 12000)}`;
  } else if (action === "structure") {
    userPrompt = `Reorganize and structure the following note titled "${title}" into clean, well-formatted Markdown with clear headings, bullet points, ==highlighted key phrases==, and logical sections. Return ONLY the improved Markdown without wrapping it in code fences.\n\nNote content:\n${content.slice(0, 12000)}`;
  } else if (action === "continue") {
    userPrompt = `Continue writing and expanding the following note titled "${title}". Match its tone and formatting. Return ONLY the continuation text.\n\nUser instruction: ${prompt || "Continue naturally with helpful details."}\n\nExisting content:\n${content.slice(0, 8000)}`;
  } else if (action === "draft") {
    userPrompt = `Create a well-structured, comprehensive Markdown note about: "${prompt || title}". Use headings, bullet lists, ==highlighted key terms==, and examples where helpful. Return ONLY the Markdown content.`;
  } else {
    userPrompt = `${prompt}\n\nContext (${title}):\n${content.slice(0, 8000)}`;
  }

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents: [{ role: "user", parts: [{ text: userPrompt }] }],
          generationConfig: {
            temperature: 0.6,
            maxOutputTokens: 2048,
          },
        }),
      }
    );

    const data = await res.json();
    if (!res.ok) {
      return NextResponse.json(
        { error: data?.error?.message || "Gemini API error" },
        { status: res.status }
      );
    }

    const text =
      data?.candidates?.[0]?.content?.parts
        ?.map((p: { text?: string }) => p.text || "")
        .join("") || "";

    return NextResponse.json({ result: text });
  } catch {
    return NextResponse.json(
      { error: "Failed to reach Gemini API" },
      { status: 502 }
    );
  }
}
