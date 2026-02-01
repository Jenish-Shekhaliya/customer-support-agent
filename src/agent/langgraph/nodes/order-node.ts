import { customerSupportAgent } from "../../customer-support-agent";
import { baseMessagesToOpenAI } from "../../../utils";
import { AgentState } from "../state";

const ORDER_SYSTEM = `You are the ORDER specialist. You have the full conversation history (memory) and access to: getOrderList, getOrderDetails, purchaseOrder.

MEMORY-FIRST: Check the conversation history BEFORE calling any tool.
- If the user's question about orders was ALREADY answered in this conversation (e.g. we already shared order list/details, or user says "if you remember we discussed my order"), respond from memory. Set "message" to the answer (summarize what was already shared). Set "nextAgent" to "supervisor". Do NOT call order tools when the answer is in the conversation.
- Only call getOrderList/getOrderDetails/purchaseOrder when the conversation does NOT contain the order information the user needs.

When you do need to fetch data:
- Check accumulatedData (you will receive it below). If order data is missing, use your tools, then add it to accumulatedData.
- After adding (or if order data already present), set nextAgent: "supervisor" if request is satisfied; or "refund" | "product" if user asked for more and we need another specialist.

Return JSON: { "message": "...", "nextAgent": "refund" | "product" | "supervisor" }. Do NOT call tools when the conversation already has the answer.`;

async function orderNode(state: AgentState): Promise<Partial<AgentState>> {
  console.log("Order node called");
  const accumulated = state.accumulatedData ?? {};
  const keys = Object.keys(accumulated);
  const accumulatedContext =
    keys.length === 0
      ? "Data we have gathered so far: (none yet)."
      : `Data we have gathered so far (accumulatedData keys): ${keys.join(", ")}.`;
  const history = baseMessagesToOpenAI(state.messages ?? []);
  const messages = [
    {
      role: "system" as const,
      content: `${ORDER_SYSTEM}\n\n--- Current context ---\n${accumulatedContext}`,
    },
    ...history,
  ];
  const contentObj = await customerSupportAgent.toolCallAgent(messages as any, {
    domain: "order",
  });
  const handoffCount = (state.handoffCount ?? 0) + 1;
  if (!contentObj) {
    return {
      messages: state.messages,
      nextAgent: "supervisor",
      userId: state.userId,
      currentIntent: state.currentIntent,
      responseData: state.responseData,
      accumulatedData: state.accumulatedData ?? {},
      handoffCount,
    };
  }
  const accumulatedData = {
    ...(state.accumulatedData ?? {}),
    order: contentObj.data ?? state.responseData,
  };
  const nextAgent =
    contentObj.nextAgent != null && String(contentObj.nextAgent).trim() !== ""
      ? contentObj.nextAgent
      : "supervisor";
  return {
    messages: state.messages,
    nextAgent,
    userId: state.userId,
    currentIntent: contentObj.message,
    responseData: contentObj.data ?? state.responseData,
    accumulatedData,
    handoffCount,
  };
}

export default orderNode;
