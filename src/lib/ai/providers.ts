import "server-only";
import { z } from "zod";

export type AiProviderSource = "backboard" | "openai" | "grounded-local";

export function isBackboardConfigured(): boolean {
  const key = process.env.BACKBOARD_API_KEY ?? "";
  return key.length > 10 && !key.includes("YOUR_BACKBOARD_IO_API_KEY");
}

export function isOpenAiConfigured(): boolean {
  const key = process.env.OPENAI_API_KEY ?? "";
  return key.length > 10 && !key.includes("YOUR_OPENAI_API_KEY");
}

function extractJsonObject(rawText: string): unknown | null {
  const trimmed = rawText.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;

  try {
    return JSON.parse(candidate);
  } catch {
    const firstBrace = candidate.indexOf("{");
    const lastBrace = candidate.lastIndexOf("}");
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      try {
        return JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

async function callBackboardJson(
  systemPrompt: string,
  userPrompt: string
): Promise<unknown | null> {
  if (!isBackboardConfigured()) return null;

  const apiKey = process.env.BACKBOARD_API_KEY!;
  const baseUrl = (
    process.env.BACKBOARD_API_URL || "https://app.backboard.io/api"
  ).replace(/\/+$/, "");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 16000);

  try {
    const response = await fetch(`${baseUrl}/threads/messages`, {
      method: "POST",
      headers: {
        "X-API-Key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        content: `${systemPrompt}\n\n---\n\n${userPrompt}\n\nRespond with valid JSON only.`,
        memory: "off",
        stream: false,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      return null;
    }

    const payload = (await response.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;
    if (!payload) return null;

    const text =
      (typeof payload.content === "string" ? payload.content : null) ??
      (typeof payload.message === "string" ? payload.message : null) ??
      (typeof (payload.data as Record<string, unknown> | undefined)?.content ===
      "string"
        ? ((payload.data as Record<string, unknown>).content as string)
        : null);

    if (!text) return null;
    return extractJsonObject(text);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function callOpenAiJson(
  systemPrompt: string,
  userPrompt: string
): Promise<unknown | null> {
  if (!isOpenAiConfigured()) return null;

  const apiKey = process.env.OPENAI_API_KEY!;
  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 16000);

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      return null;
    }

    const data = (await response.json().catch(() => null)) as {
      choices?: Array<{ message?: { content?: string } }>;
    } | null;

    const content = data?.choices?.[0]?.message?.content;
    if (!content) return null;

    return extractJsonObject(content);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Runs structured AI inference using Backboard.io as primary provider,
 * falling back cleanly to OpenAI if Backboard.io fails or is unconfigured,
 * and finally to a deterministic grounded builder so the workspace never breaks.
 */
export async function generateStructuredAi<T>(options: {
  schema: z.ZodType<T>;
  systemPrompt: string;
  userPrompt: string;
  fallback: () => T;
}): Promise<{ data: T; provider: AiProviderSource }> {
  const backboardRaw = await callBackboardJson(
    options.systemPrompt,
    options.userPrompt
  );
  if (backboardRaw) {
    const parsed = options.schema.safeParse(backboardRaw);
    if (parsed.success) {
      return { data: parsed.data, provider: "backboard" };
    }
  }

  const openaiRaw = await callOpenAiJson(
    options.systemPrompt,
    options.userPrompt
  );
  if (openaiRaw) {
    const parsed = options.schema.safeParse(openaiRaw);
    if (parsed.success) {
      return { data: parsed.data, provider: "openai" };
    }
  }

  return { data: options.fallback(), provider: "grounded-local" };
}
