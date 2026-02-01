import OpenAI from "openai";
import { OPENAI_CONFIG } from "../configs";
import {
  ChatCompletionMessageParam,
  ChatCompletionTool,
} from "openai/resources/index";
import { OPENAI } from "../constants";
import { orderHelper } from "../helpers/order.helper";
import { productHelper, ragHelper } from "../helpers";

class CustomerSupportAgent {
  openai: OpenAI;

  constructor() {
    this.openai = new OpenAI({ apiKey: OPENAI_CONFIG.API_KEY });
  }

  async call(
    messages: ChatCompletionMessageParam[],
    tool: string,
    options?: { includeTools?: boolean; tools?: ChatCompletionTool[] }
  ) {
    const includeTools = options?.includeTools !== false;
    const tools = options?.tools ?? this.getTools();
    const response = await this.openai.chat.completions.create({
      model: OPENAI_CONFIG.MODEL,
      messages,
      response_format: OPENAI[tool] || OPENAI.default,
      temperature: 1,
      top_p: 1,
      ...(includeTools
        ? { tools, tool_choice: "auto" as const }
        : {}),
    });
    return response.choices[0].message;
  }

  /** Returns only the tools allowed for this specialist domain. */
  getToolsForDomain(domain: "order" | "product" | "refund"): ChatCompletionTool[] {
    const all = this.getTools();
    const orderNames = ["getOrderList", "getOrderDetails", "purchaseOrder"];
    const productNames = ["getProductList"];
    const refundNames = ["searchRefundPolicy"];
    const names =
      domain === "order"
        ? orderNames
        : domain === "product"
          ? productNames
          : refundNames;
    return all.filter(
      (t) => t.type === "function" && t.function && names.includes(t.function.name)
    ) as ChatCompletionTool[];
  }

  getTools(): ChatCompletionTool[] {
    return [
      {
        type: "function",
        function: {
          name: "getOrderList",
          description: "Get order list",
          parameters: {
            type: "object",
            properties: {
              userId: { type: "string" },
              status: {
                type: "string",
                enum: ["COMPLETED", "PENDING"],
              },
            },
            required: ["userId", "status"],
          },
        },
      },
      {
        type: "function",
        function: {
          name: "getOrderDetails",
          description: "Get order details",
          parameters: {
            type: "object",
            properties: {
              orderId: { type: "string" },
              userId: { type: "string" },
            },
            required: ["orderId", "userId"],
          },
        },
      },
      {
        type: "function",
        function: {
          name: "getProductList",
          description:
            "Get list of all available products. Use this when user asks about available products, wants to see products, or wants to browse products.",
          parameters: {
            type: "object",
            properties: {},
            required: [],
          },
        },
      },
      {
        type: "function",
        function: {
          name: "purchaseOrder",
          description:
            "Place an order for one or more products with specified quantities. Use this when user wants to purchase products or place an order. Can handle multiple products in a single order.",
          parameters: {
            type: "object",
            properties: {
              userId: { type: "string" },
              products: {
                type: "array",
                description: "Array of products to order",
                items: {
                  type: "object",
                  properties: {
                    productId: {
                      type: "string",
                      description: "The ID of the product to purchase",
                    },
                    quantity: {
                      type: "number",
                      description: "The quantity of this product to order",
                    },
                  },
                  required: ["productId", "quantity"],
                },
              },
            },
            required: ["userId", "products"],
          },
        },
      },
      {
        type: "function",
        function: {
          name: "searchRefundPolicy",
          description:
            "Search the refund and cancellation policy document using semantic search. ONLY use this tool when the user asks questions about refunds, cancellations, return policies, or any policy-related questions. This tool searches the stored refund policy documents to find relevant information.",
          parameters: {
            type: "object",
            properties: {
              query: {
                type: "string",
                description:
                  "A well-crafted search query based on the user's question. Extract the key concepts and intent from the user's question and create a concise, semantic search query. For example, if user asks 'How do I get my money back?', use 'refund process how to get money back'. If user asks 'Can I cancel my order?', use 'order cancellation policy'. Focus on the core intent and key terms related to refunds, cancellations, returns, or policy questions.",
              },
            },
            required: ["query"],
          },
        },
      },
    ];
  }

  async toolCallAgent(
    messages: ChatCompletionMessageParam[],
    options?: { domain?: "order" | "product" | "refund" }
  ) {
    let latCalledTool = "default";
    let lastToolData: Record<string, unknown> | unknown[] | null = null;
    const tools = options?.domain
      ? this.getToolsForDomain(options.domain)
      : this.getTools();
    while (true) {
      const response = await customerSupportAgent.call(messages, latCalledTool, {
        includeTools: true,
        tools,
      });
      if (response.tool_calls && response.tool_calls.length > 0) {
        // Process only the first tool call per turn to avoid multiple parallel tool calls
        const toolCall = response.tool_calls[0];
        if (toolCall.type === "function") {
          const tool = toolCall.function.name;
          const toolArgs = JSON.parse(toolCall.function.arguments);
          let data = null;
          if (tool === "getOrderList") {
            const [row] = (
              await orderHelper.getOrderList(
                toolArgs["userId"],
                toolArgs["status"]
              )
            ).rows;
            console.log("getOrderList data:", row);
            data = row;
            lastToolData =
              row != null ? (row as Record<string, unknown>) : null;
          } else if (tool === "getOrderDetails") {
            const [row] = (
              await orderHelper.getOrderDetails(toolArgs["orderId"])
            ).rows;
            data = row;
            lastToolData =
              row != null ? (row as Record<string, unknown>) : null;
          } else if (tool === "getProductList") {
            const rows = (await productHelper.getProductList()).rows;
            data = rows;
            lastToolData = Array.isArray(rows) ? (rows as unknown[]) : null;
          } else if (tool === "purchaseOrder") {
            const products = (toolArgs["products"] || []).map((p: any) => ({
              productId: parseInt(p.productId),
              quantity: parseInt(p.quantity),
            }));
            const result = await orderHelper.purchaseOrder(
              parseInt(toolArgs["userId"]),
              products
            );
            data = result;
            lastToolData =
              result != null ? (result as Record<string, unknown>) : null;
          } else if (tool === "searchRefundPolicy") {
            console.log("Searching refund policy...");
            const results = await ragHelper.searchRefundPolicy(
              toolArgs["query"]
            );
            data = results;
            lastToolData =
              results != null ? (results as Record<string, unknown>) : null;
          }
          latCalledTool = tool;
          // Send only this tool call so the API expects a single tool result
          messages.push({
            ...response,
            tool_calls: [toolCall],
          });
          messages.push({
            role: "tool",
            tool_call_id: toolCall.id,
            content: JSON.stringify(data),
          });
        }
      } else {
        // No more tool calls, break the loop and display the response
        if (response.content) {
          const contentObj =
            typeof response.content === "string"
              ? JSON.parse(response.content)
              : response.content;
          return {
            ...contentObj,
            data: lastToolData ?? undefined,
          };
        }
        // No content (e.g. model returned empty); return safe fallback so nodes don't crash
        return {
          message: "I couldn't complete that. Please try again.",
          nextAgent: undefined,
          data: lastToolData ?? undefined,
        };
      }
    }
  }
}

export const customerSupportAgent = new CustomerSupportAgent();
