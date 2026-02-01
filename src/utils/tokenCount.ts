import { encodingForModel, getEncoding } from "js-tiktoken";
import { BaseMessage } from "@langchain/core/messages";
import { OPENAI_CONFIG } from "../configs";

/** Approximate overhead per chat message (role + formatting). */
const CHAT_MESSAGE_OVERHEAD = 4;

function getMessageContent(msg: BaseMessage): string {
  const raw = msg.content;
  if (typeof raw === "string") return raw;
  if (Array.isArray(raw)) {
    return raw
      .map((block: unknown) =>
        typeof block === "object" && block !== null && "text" in block
          ? (block as { text: string }).text
          : String(block)
      )
      .join("");
  }
  return String(raw ?? "");
}

function getEncoder(model?: string | null) {
  const name = model ?? OPENAI_CONFIG.MODEL ?? "gpt-4o-mini";
  try {
    return encodingForModel(name as "gpt-4o-mini");
  } catch {
    return getEncoding("cl100k_base");
  }
}

/**
 * Returns total token count for a list of messages (content + overhead).
 * Used to decide when to trigger summarization.
 */
export function countTokensForMessages(
  messages: BaseMessage[],
  model?: string | null
): number {
  if (messages.length === 0) return 0;
  const encoder = getEncoder(model);
  let total = 0;
  for (const msg of messages) {
    const content = getMessageContent(msg);
    total += encoder.encode(content).length + CHAT_MESSAGE_OVERHEAD;
  }
  return total;
}

/**
 * Returns token count for a plain string (e.g. user_personality).
 * Used to decide when to summarize personality.
 */
export function countTokensForText(
  text: string,
  model?: string | null
): number {
  if (!text || text.trim().length === 0) return 0;
  const encoder = getEncoder(model);
  return encoder.encode(text.trim()).length;
}
