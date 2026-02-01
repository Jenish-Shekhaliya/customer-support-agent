export const OPENAI = {
  getOrderList: {
    type: "json_schema",
    json_schema: {
      name: "response",
      schema: {
        type: "object",
        properties: {
          message: {
            type: "string",
            description:
              "The OpenAI assistant's response message about the order list",
          },
          nextAgent: {
            type: ["string", "null"],
            description:
              "Next agent to hand off to: 'order', 'refund', 'product', or 'supervisor'. Use null or empty string when no agent should be called (conversation is done or responding directly).",
          },
          orders: {
            type: "array",
            items: {
              type: "object",
              properties: {
                id: { type: "string" },
                status: { type: "string" },
                total: { type: "number" },
              },
            },
          },
        },
        required: ["message", "nextAgent"],
      },
    },
  },
  getOrderDetails: {
    type: "json_schema",
    json_schema: {
      name: "response",
      schema: {
        type: "object",
        properties: {
          message: {
            type: "string",
            description:
              "The OpenAI assistant's response message about the order details",
          },
          nextAgent: {
            type: ["string", "null"],
            description:
              "Next agent to hand off to: 'order', 'refund', 'product', or 'supervisor'. Use null or empty string when no agent should be called (conversation is done or responding directly).",
          },
          order: {
            type: "object",
            properties: {
              id: { type: "string" },
              status: { type: "string" },
              total: { type: "number" },
              items: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    productId: { type: "string" },
                    quantity: { type: "number" },
                    price: { type: "number" },
                  },
                },
              },
            },
          },
        },
        required: ["message", "nextAgent"],
      },
    },
  },
  getProductList: {
    type: "json_schema",
    json_schema: {
      name: "response",
      schema: {
        type: "object",
        properties: {
          message: {
            type: "string",
            description:
              "The OpenAI assistant's response message about the product list",
          },
          nextAgent: {
            type: ["string", "null"],
            description:
              "Next agent to hand off to: 'order', 'refund', 'product', or 'supervisor'. Use null or empty string when no agent should be called (conversation is done or responding directly).",
          },
          products: {
            type: "array",
            items: {
              type: "object",
              properties: {
                id: { type: "string" },
                name: { type: "string" },
                price: { type: "number" },
                description: { type: "string" },
              },
            },
          },
        },
        required: ["message", "nextAgent"],
      },
    },
  },
  purchaseOrder: {
    type: "json_schema",
    json_schema: {
      name: "response",
      schema: {
        type: "object",
        properties: {
          message: {
            type: "string",
            description:
              "The OpenAI assistant's response message confirming the order placement",
          },
          nextAgent: {
            type: ["string", "null"],
            description:
              "Next agent to hand off to: 'order', 'refund', 'product', or 'supervisor'. Use null or empty string when no agent should be called (conversation is done or responding directly).",
          },
          order: {
            type: "object",
            properties: {
              orderId: { type: "string" },
              items: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    productId: { type: "string" },
                    quantity: { type: "number" },
                    price: { type: "number" },
                  },
                },
              },
              total: { type: "number" },
              status: { type: "string" },
            },
          },
        },
        required: ["message", "nextAgent"],
      },
    },
  },
  searchRefundPolicy: {
    type: "json_schema",
    json_schema: {
      name: "response",
      schema: {
        type: "object",
        properties: {
          message: {
            type: "string",
            description:
              "The OpenAI assistant's response message about the refund policy search results",
          },
          nextAgent: {
            type: ["string", "null"],
            description:
              "Next agent to hand off to: 'order', 'refund', 'product', or 'supervisor'. Use null or empty string when no agent should be called (conversation is done or responding directly).",
          },
          results: {
            type: "array",
            items: {
              type: "object",
              properties: {
                content: { type: "string" },
                similarity: { type: "number" },
                chunkIndex: { type: "number" },
              },
            },
          },
        },
        required: ["message", "nextAgent", "results"],
      },
    },
  },
  default: {
    type: "json_schema",
    json_schema: {
      name: "response",
      schema: {
        type: "object",
        properties: {
          message: {
            type: "string",
            description:
              "The OpenAI assistant's response message (or category name when routing)",
          },
          nextAgent: {
            type: ["string", "null"],
            description:
              "Next agent to hand off to: 'order', 'refund', 'product', or 'supervisor'. Use null or empty string when no agent should be called (e.g. greeting, general reply, or out-of-scope).",
          },
        },
        required: ["message", "nextAgent"],
      },
    },
  },
} as const;
