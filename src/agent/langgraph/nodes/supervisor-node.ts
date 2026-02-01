import { customerSupportAgent } from "../../customer-support-agent";
import { baseMessagesToOpenAI, formatAccumulatedData } from "../../../utils";
import { AgentState } from "../state";

const SUPERVISOR_SYSTEM = `You are a router for a customer support system. You have the full conversation history (memory) in the messages below.

MEMORY-FIRST: Before routing to any specialist, check the conversation history.
- If the user is asking about something ALREADY discussed in this conversation (e.g. "if you remember we talked about refund policy", "what was that you said about orders?", "as we discussed earlier"), answer directly from the conversation. Set "message" to your reply (summarize or restate what was already shared). Set "nextAgent" to null. Do NOT route to a specialist when the answer is in memory.
- Only set nextAgent to "order" | "refund" | "product" when we do NOT have the information in the conversation and need to call a specialist to fetch data.

When you do need to route, classify into:
- 'order': Questions about orders, order status, order history (when not already in conversation)
- 'refund': Questions about refunds, cancellations, returns, refund policy (when not already in conversation)
- 'product': Questions about products, browsing, product details (when not already in conversation)
- For greetings only or completely unclear intent: reply in "message" and set nextAgent to null.

Multi-part requests: If the user asks for more than one thing and we have none in memory, route to the first or most prominent intent. Specialists will hand off to each other, then return to you to format and end.

Respond with JSON: { "message": "order" | "refund" | "product" or your reply text, "nextAgent": "order" | "refund" | "product" | null }.`;

async function supervisorNode(state: AgentState): Promise<Partial<AgentState>> {
  console.log("Supervisor node called");

  const accumulated = state.accumulatedData ?? {};
  const hasAccumulatedData =
    typeof accumulated === "object" &&
    accumulated !== null &&
    Object.keys(accumulated).length > 0;

  if (hasAccumulatedData) {
    const formattedMessage = formatAccumulatedData(
      accumulated as Record<string, unknown>
    );
    return {
      messages: state.messages,
      nextAgent: undefined,
      userId: state.userId,
      currentIntent: formattedMessage || state.currentIntent,
      responseData: accumulated as Record<string, unknown>,
    };
  }

  const history = baseMessagesToOpenAI(state.messages ?? []);
  const messages = [
    { role: "system" as const, content: SUPERVISOR_SYSTEM },
    ...history,
  ];
  const response = await customerSupportAgent.call(messages as any, "default", {
    includeTools: false,
  });
  console.log("Supervisor node response:", response);
  const contentObj =
    response.content != null
      ? typeof response.content === "string"
        ? JSON.parse(response.content)
        : response.content
      : null;

  const nextAgent =
    contentObj?.nextAgent != null && String(contentObj.nextAgent).trim() !== ""
      ? contentObj.nextAgent
      : undefined;
  const message =
    contentObj?.message != null ? contentObj.message : state.currentIntent;

  return {
    messages: state.messages,
    nextAgent,
    userId: state.userId,
    currentIntent: message,
  };
}

export default supervisorNode;
