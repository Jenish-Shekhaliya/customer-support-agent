import { Annotation } from "@langchain/langgraph";
import { BaseMessage } from "@langchain/core/messages";

/** Runtime state schema for StateGraph. Use this when constructing the graph. */
export const AgentStateAnnotation = Annotation.Root({
  messages: Annotation<BaseMessage[]>({
    reducer: (left, right) =>
      left.concat(Array.isArray(right) ? right : [right]),
    default: () => [],
  }),
  nextAgent: Annotation<string | undefined>(),
  userId: Annotation<number | undefined>(),
  currentIntent: Annotation<string | undefined>(),
  /** Tool/agent result data to show to the user at the end (e.g. orders, order details, products). */
  responseData: Annotation<Record<string, unknown> | unknown[] | undefined>(),
  /** Data gathered by specialists (order, refund, product); supervisor formats this and ends. */
  accumulatedData: Annotation<Record<string, unknown>>({
    value: (left, right) => ({
      ...(typeof left === "object" && left !== null ? left : {}),
      ...(typeof right === "object" && right !== null ? right : {}),
    }),
    default: () => ({}),
  }),
  /** Number of specialist steps so far; used to cap handoffs and prevent infinite loops. */
  handoffCount: Annotation<number>({
    value: (_, right) => (right !== undefined ? right : 0),
    default: () => 0,
  }),
});

/** Inferred state type for use in nodes. */
export type AgentState = typeof AgentStateAnnotation.State;
