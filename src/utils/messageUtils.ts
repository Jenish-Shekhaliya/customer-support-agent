import {
  BaseMessage,
  HumanMessage,
  AIMessage,
  SystemMessage,
} from "@langchain/core/messages";
import { ChatCompletionMessageParam } from "openai/resources/index";

/**
 * Converts LangChain BaseMessage[] to OpenAI ChatCompletionMessageParam[].
 * Used so the graph's conversation history can be passed to the OpenAI API.
 */
export function baseMessagesToOpenAI(
  messages: BaseMessage[]
): ChatCompletionMessageParam[] {
  return messages.map((msg) => {
    let role: "user" | "assistant" | "system" = "user";
    if (msg instanceof HumanMessage) role = "user";
    else if (msg instanceof AIMessage) role = "assistant";
    else if (msg instanceof SystemMessage) role = "system";

    const raw = msg.content;
    const content =
      typeof raw === "string"
        ? raw
        : Array.isArray(raw)
        ? raw
            .map((block: unknown) =>
              typeof block === "object" && block !== null && "text" in block
                ? (block as { text: string }).text
                : String(block)
            )
            .join("")
        : String(raw ?? "");

    return { role, content };
  });
}
