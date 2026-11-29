import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { getLlmClient } from "./client";

const PROMPT_VERSION = "decision-v1";

export async function decideYesNo(question, input) {
  const client = getLlmClient();

  const systemPrompt = await readFile(
    path.join(
      process.cwd(),
      "prompts/" + PROMPT_VERSION + ".md"
    ),
    "utf8"
  );

  const signal = AbortSignal.timeout(30_000);
  const started = performance.now();
  let response;

  try {
    response = await client.chat.completions.create(
      {
        model: process.env.LLM_MODEL,
        temperature: 0,
        max_tokens: 1024,
        messages: [
          {
            role: "system",
            content: systemPrompt,
          },
          {
            role: "user",
            content: JSON.stringify({ question, input }),
          },
        ],
      },
      { signal }
    );
  } catch (error) {
    if (
      signal.aborted ||
      error.name === "APIConnectionTimeoutError"
    ) {
      throw new Error(
        "The model request timed out after 30 seconds."
      );
    }

    if (error.status === 401 || error.status === 403) {
      throw new Error(
        "The model provider rejected API access. Check the key and permissions."
      );
    }

    if (error.status === 429) {
      throw new Error(
        "The model provider rate limit was reached. Try again later."
      );
    }

    throw new Error(
      "The model request failed" +
      (error.status ? " (HTTP " + error.status + ")." : ".")
    );
  }

  const providerError =
    response.error ?? response.choices?.[0]?.error;

  if (providerError) {
    throw new Error("The model provider reported an error.");
  }

  const raw = response.choices?.[0]?.message?.content;
  const answer = typeof raw === "string" ? raw.trim() : "";

  if (!["YES", "NO"].includes(answer)) {
    throw new Error(
      "The model did not return exactly YES or NO."
    );
  }

  console.log(JSON.stringify({
    event: "ai_decision",
    answer,
    promptVersion: PROMPT_VERSION,
    model: response.model ?? process.env.LLM_MODEL,
    inputTokens: response.usage?.prompt_tokens ?? null,
    outputTokens: response.usage?.completion_tokens ?? null,
    costCredits: response.usage?.cost ?? null,
    durationMs: Math.round(performance.now() - started),
  }));

  return answer;
}