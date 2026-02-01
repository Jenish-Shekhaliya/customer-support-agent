import OpenAI from "openai";
import { OPENAI_CONFIG } from "../configs";
import { BaseMessage } from "@langchain/core/messages";
import { baseMessagesToOpenAI } from "./messageUtils";

const SUMMARIZE_SYSTEM = `Summarize this customer support conversation in 2-4 short paragraphs. Preserve:
- What the user asked for (orders, refunds, products, etc.)
- Key facts and outcomes (e.g. order IDs, policy points, decisions)
- Any open or unresolved points

Keep the summary concise and factual. Output only the summary text, no preamble.`;

/**
 * Summarizes conversation history so prompts don't grow unbounded.
 * Call only when message count (or context) exceeds your threshold.
 */
export async function summarizeConversation(
  messages: BaseMessage[]
): Promise<string> {
  if (messages.length === 0) return "";
  const openai = new OpenAI({ apiKey: OPENAI_CONFIG.API_KEY });
  const apiMessages = baseMessagesToOpenAI(messages);
  const response = await openai.chat.completions.create({
    model: OPENAI_CONFIG.MODEL ?? "gpt-4o-mini",
    messages: [
      { role: "system", content: SUMMARIZE_SYSTEM },
      ...apiMessages,
    ],
    temperature: 0.3,
    max_tokens: 500,
  });
  const content = response.choices[0]?.message?.content;
  return typeof content === "string" ? content.trim() : "";
}

const SUMMARIZE_PERSONALITY_SYSTEM = `Summarize this user personality / preferences text into a short list of key points (bullet or numbered). Preserve:
- Stated preferences (e.g. communication style, product preferences)
- Important facts the user shared about themselves
- Any constraints or requirements they mentioned

Keep it concise. Output only the summary, no preamble.`;

/**
 * Summarizes user_personality text to key points when it exceeds token threshold.
 */
export async function summarizePersonality(text: string): Promise<string> {
  if (!text || text.trim().length === 0) return "";
  const openai = new OpenAI({ apiKey: OPENAI_CONFIG.API_KEY });
  const response = await openai.chat.completions.create({
    model: OPENAI_CONFIG.MODEL ?? "gpt-4o-mini",
    messages: [
      { role: "system", content: SUMMARIZE_PERSONALITY_SYSTEM },
      { role: "user", content: text },
    ],
    temperature: 0.3,
    max_tokens: 500,
  });
  const content = response.choices[0]?.message?.content;
  return typeof content === "string" ? content.trim() : "";
}

const EXTRACT_PERSONALITY_SYSTEM = `You are given a short exchange: the user's message and the assistant's reply.
Decide if anything is worth remembering long-term about this user (preferences, style, facts they shared, constraints).
If there is nothing worth remembering, respond with exactly: NONE
If there is something worth remembering, output 1-3 short bullet points. Be concise. No preamble.`;

/**
 * Uses LLM to extract personality-worthy points from a user/assistant exchange.
 * Returns null or empty string if nothing worth remembering; otherwise returns the bullet points.
 */
export async function extractPersonalityWorthMemory(
  userMessage: string,
  assistantMessage: string
): Promise<string | null> {
  const openai = new OpenAI({ apiKey: OPENAI_CONFIG.API_KEY });
  const response = await openai.chat.completions.create({
    model: OPENAI_CONFIG.MODEL ?? "gpt-4o-mini",
    messages: [
      { role: "system", content: EXTRACT_PERSONALITY_SYSTEM },
      {
        role: "user",
        content: `User: ${userMessage}\n\nAssistant: ${assistantMessage}`,
      },
    ],
    temperature: 0.2,
    max_tokens: 200,
  });
  const content = response.choices[0]?.message?.content;
  const trimmed = typeof content === "string" ? content.trim() : "";
  if (!trimmed || trimmed.toUpperCase() === "NONE") return null;
  return trimmed;
}
