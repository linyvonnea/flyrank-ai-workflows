import "server-only";
import OpenAI from "openai";

export function getLlmClient() {
  for (const name of ["LLM_BASE_URL", "LLM_API_KEY", "LLM_MODEL"]) {
    if (!process.env[name]?.trim()) {
      throw new Error("Missing " + name + " in .env.local");
    }
  }

  return new OpenAI({
    baseURL: process.env.LLM_BASE_URL,
    apiKey: process.env.LLM_API_KEY,
    timeout: 30_000,
    maxRetries: 0,
  });
}