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
        required: ["message"],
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
        required: ["message"],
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
        required: ["message"],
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
        required: ["message"],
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
            description: "The OpenAI assistant's response message",
          },
        },
        required: ["message"],
      },
    },
  },
} as const;
