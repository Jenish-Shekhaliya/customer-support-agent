import { StateGraph, START, END, MemorySaver } from "@langchain/langgraph";
import { AgentStateAnnotation } from "./state";
import routerNode from "./nodes/router";
import orderNode from "./nodes/order-node";
import productNode from "./nodes/product-node";
import refundNode from "./nodes/refund-node";
import supervisorNode from "./nodes/supervisor-node";

const graph = new StateGraph(AgentStateAnnotation)
  .addNode("router", routerNode)
  .addNode("order", orderNode)
  .addNode("product", productNode)
  .addNode("refund", refundNode)
  .addNode("supervisor", supervisorNode)
  .addEdge(START, "supervisor")
  .addConditionalEdges("supervisor", routerNode)
  .addConditionalEdges("order", routerNode)
  .addConditionalEdges("product", routerNode)
  .addConditionalEdges("refund", routerNode);

const checkpointer = new MemorySaver();
const app = graph.compile({ checkpointer });

export default app;
