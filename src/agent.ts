import "dotenv/config";
import * as readline from "readline";
import { randomUUID } from "crypto";
import { BaseMessage, HumanMessage, AIMessage } from "@langchain/core/messages";
import { userHelper, conversationHistoryHelper } from "./helpers";
import app from "./agent/langgraph/graph";
import {
  formatResponseData,
  summarizeConversation,
  countTokensForMessages,
  extractPersonalityWorthMemory,
} from "./utils";

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

/** When conversation reaches this many tokens, older turns are summarized. */
const TOKEN_THRESHOLD = 4000;
/** Number of recent messages to keep after summarization (rest become summary). */
const RECENT_MESSAGES_KEEP = 4;
/** When user_personality exceeds this many tokens, it is summarized to key points. */
const PERSONALITY_TOKEN_THRESHOLD = 2000;
const USER_ID = 1;

/** Conversation ID for this session; messages persisted to conversation_history by this id. */
let conversationId: string;
/** Conversation history for multi-turn context. Passed into the graph each turn. */
let conversationHistory: BaseMessage[] = [];

/**
 * Load conversation history from DB by conversation_id. If over token threshold, summarize older part and keep recent.
 */
async function loadAndMaybeSummarizeHistory(
  convId: string
): Promise<BaseMessage[]> {
  const rows = await conversationHistoryHelper.getMessages(convId);
  if (rows.length === 0) return [];

  const loaded: BaseMessage[] = rows.map((row) =>
    row.role === "assistant"
      ? new AIMessage(row.content)
      : new HumanMessage(row.content)
  );

  const tokenCount = countTokensForMessages(loaded);
  if (
    tokenCount < TOKEN_THRESHOLD ||
    loaded.length <= RECENT_MESSAGES_KEEP
  ) {
    return loaded;
  }

  const toSummarize = loaded.slice(0, -RECENT_MESSAGES_KEEP);
  const recent = loaded.slice(-RECENT_MESSAGES_KEEP);
  try {
    const summary = await summarizeConversation(toSummarize);
    if (summary) {
      return [
        new HumanMessage("Previous conversation summary:\n" + summary),
        ...recent,
      ];
    }
  } catch (err) {
    console.error("Summarization of loaded history failed, keeping recent only:", err);
  }
  return recent;
}

async function chat() {
  rl.question("\nYou: ", async (userInput) => {
    if (
      userInput.toLowerCase() === "exit" ||
      userInput.toLowerCase() === "quit"
    ) {
      console.log("\nGoodbye!");
      rl.close();
      return;
    }

    const [userRow] = (await userHelper.getUserDetails(USER_ID)).rows;
    const userDetails = userRow
      ? `User Details - ID: ${userRow.id}, Name: ${userRow.name}, Email: ${userRow.email}\n\n${userInput}`
      : userInput;

    let personalityContextMessage: BaseMessage | null = null;
    try {
      const personality = await userHelper.getPersonality(USER_ID);
      if (personality && personality.trim().length > 0) {
        const personalityContext =
          "Known user preferences / personality (use for personalized replies):\n" +
          personality.trim();
        personalityContextMessage = new HumanMessage(personalityContext);
      }
    } catch (err) {
      console.error("Failed to load user personality, continuing without:", err);
    }

    const tokenCount = countTokensForMessages(conversationHistory);
    if (
      tokenCount >= TOKEN_THRESHOLD &&
      conversationHistory.length > RECENT_MESSAGES_KEEP
    ) {
      const toSummarize = conversationHistory.slice(
        0,
        -RECENT_MESSAGES_KEEP
      );
      const recent = conversationHistory.slice(-RECENT_MESSAGES_KEEP);
      try {
        const summary = await summarizeConversation(toSummarize);
        if (summary) {
          conversationHistory = [
            new HumanMessage(
              "Previous conversation summary:\n" + summary
            ),
            ...recent,
          ];
        }
      } catch (err) {
        console.error("Summarization failed, keeping recent messages only:", err);
        conversationHistory = recent;
      }
    }

    conversationHistory.push(new HumanMessage(userDetails));

    const messagesForInvoke =
      personalityContextMessage !== null
        ? [personalityContextMessage, ...conversationHistory]
        : conversationHistory;

    try {
      console.log("\nAI: Thinking...");
      const response = await app.invoke(
        {
          messages: messagesForInvoke,
          userId: USER_ID,
          currentIntent: userDetails,
        },
        {
          configurable: { thread_id: conversationId },
        }
      );

      // AI reply is set by the node (supervisor or specialist) in currentIntent; messages are input history (last is user's message)
      const aiResponse = response.currentIntent ?? "No response from AI.";

      // console.log("\n--- AI response (for debugging) ---");
      // console.log(JSON.stringify(response, null, 2));
      // console.log("----------------------------------\n");
      console.log(`AI: ${aiResponse}`);
      conversationHistory.push(new AIMessage(aiResponse));

      try {
        await conversationHistoryHelper.saveMessage(
          conversationId,
          USER_ID,
          "user",
          userInput
        );
        await conversationHistoryHelper.saveMessage(
          conversationId,
          USER_ID,
          "assistant",
          aiResponse
        );
      } catch (err) {
        console.error("Failed to save conversation history:", err);
      }

      try {
        const worthRemembering = await extractPersonalityWorthMemory(
          userInput,
          aiResponse
        );
        if (worthRemembering && worthRemembering.trim().length > 0) {
          await userHelper.appendPersonalityOrSummarize(
            USER_ID,
            worthRemembering.trim(),
            PERSONALITY_TOKEN_THRESHOLD
          );
        }
      } catch (err) {
        console.error("Failed to update user personality:", err);
      }

      if (response.responseData != null) {
        const data = response.responseData as Record<string, unknown>;
        const isAccumulated =
          typeof data === "object" &&
          data !== null &&
          !Array.isArray(data) &&
          (data.order != null || data.refund != null || data.product != null);
        if (!isAccumulated) {
          const formatted = formatResponseData(response.responseData);
          if (formatted) {
            console.log("\n--- Details ---");
            console.log(formatted);
            console.log("----------------");
          }
        }
      }
    } catch (error) {
      console.error("Error:", error);
    }

    // Continue the conversation
    chat();
  });
}

async function start() {
  const resumeId = process.argv[2]?.trim();
  if (resumeId) {
    conversationId = resumeId;
    console.log(`Resuming conversation: ${conversationId}\n`);
    try {
      conversationHistory = await loadAndMaybeSummarizeHistory(conversationId);
      if (conversationHistory.length > 0) {
        console.log(
          `Loaded ${conversationHistory.length} message(s) from history (summarized if long).\n`
        );
      }
    } catch (err) {
      console.error("Failed to load conversation history, starting fresh:", err);
      conversationHistory = [];
    }
  } else {
    conversationId = randomUUID();
    conversationHistory = [];
    console.log(`New conversation ID: ${conversationId}`);
    console.log("(Resume later with: npm run agent -- " + conversationId + ")\n");
  }
  console.log("Chat with AI (type 'exit' or 'quit' to end)\n");
  chat();
}
start();
