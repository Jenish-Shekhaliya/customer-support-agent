import { END } from "@langchain/langgraph";
import { AgentState } from "../state";

const MAX_HANDOFFS = 5;

async function routerNode(state: AgentState) {
  console.log("Router node called");
  const count = state.handoffCount ?? 0;
  if (count >= MAX_HANDOFFS) {
    return END;
  }
  if (state.nextAgent === "supervisor") {
    return "supervisor";
  } else if (state.nextAgent === "order") {
    return "order";
  } else if (state.nextAgent === "product") {
    return "product";
  } else if (state.nextAgent === "refund") {
    return "refund";
  } else {
    return END;
  }
}

export default routerNode;
