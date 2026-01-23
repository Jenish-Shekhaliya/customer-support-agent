import OpenAI from "openai";
import { OPENAI_CONFIG } from "../configs";
import {
  ChatCompletionMessageParam,
  ChatCompletionTool,
} from "openai/resources/index";
import { OPENAI } from "../constants";

class CustomerSupportAgent {
  openai: OpenAI;

  constructor() {
    this.openai = new OpenAI({ apiKey: OPENAI_CONFIG.API_KEY });
  }

  async call(messages: ChatCompletionMessageParam[], tool: string) {
    const response = await this.openai.chat.completions.create({
      model: OPENAI_CONFIG.MODEL,
      messages,
      response_format: OPENAI[tool] || OPENAI.default,
      temperature: 1,
      top_p: 1,
      tools: this.getTools(),
      tool_choice: "auto",
    });
    return response.choices[0].message;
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
            "Place an order for a product with specified quantity. Use this when user wants to purchase a product or place an order.",
          parameters: {
            type: "object",
            properties: {
              userId: { type: "string" },
              productId: {
                type: "string",
                description: "The ID of the product to purchase",
              },
              quantity: {
                type: "number",
                description: "The quantity of the product to order",
              },
            },
            required: ["userId", "productId", "quantity"],
          },
        },
      },
    ];
  }
}

export const customerSupportAgent = new CustomerSupportAgent();
