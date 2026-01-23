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
    ];
  }
}

export const customerSupportAgent = new CustomerSupportAgent();
