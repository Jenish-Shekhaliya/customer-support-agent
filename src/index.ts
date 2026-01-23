import "dotenv/config";
import * as readline from "readline";
import { customerSupportAgent } from "./agent/customer-support-agent";
import { ChatCompletionMessageParam } from "openai/resources/index";
import { orderHelper, userHelper, productHelper } from "./helpers";

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const messages: ChatCompletionMessageParam[] = [];

async function chat() {
  rl.question("\nYou: ", async (userInput) => {
    if (
      userInput.toLowerCase() === "exit" ||
      userInput.toLowerCase() === "quit"
    ) {
      console.log("\nGoodbye!");
      rl.close();
      return;
    }

    // Add system prompt at the start of conversation
    if (messages.length === 0) {
      messages.push({
        role: "system",
        content:
          "You are a helpful customer support agent. Assist users with their orders and provide friendly, professional support. You have access to tools: getOrderList (to retrieve all orders), getOrderDetails (requires orderId parameter to get specific order details), getProductList (to show available products), and purchaseOrder (requires userId, productId, and quantity to place an order). Use these tools proactively when users ask about their orders or want to purchase products.",
      });
    }

    const [userRow] = (await userHelper.getUserDetails(1)).rows;
    const userDetails = userRow
      ? `User Details - ID: ${userRow.id}, Name: ${userRow.name}, Email: ${userRow.email}\n\n${userInput}`
      : userInput;

    // Add user message to conversation
    messages.push({
      role: "user",
      content: userDetails,
    });

    try {
      console.log("\nAI: Thinking...");
      let latCalledTool = "default";
      // Call the agent with default tool
      while (true) {
        const response = await customerSupportAgent.call(
          messages,
          latCalledTool
        );
        console.log("tool calls:");
        for (const toolCall of response?.tool_calls || []) {
          console.log(toolCall);
        }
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
              data = row;
            } else if (tool === "getOrderDetails") {
              const [row] = (
                await orderHelper.getOrderDetails(toolArgs["orderId"])
              ).rows;
              console.log(row);
              data = row;
            } else if (tool === "getProductList") {
              const rows = (await productHelper.getProductList()).rows;
              data = rows;
            } else if (tool === "purchaseOrder") {
              const result = await orderHelper.purchaseOrder(
                parseInt(toolArgs["userId"]),
                parseInt(toolArgs["productId"]),
                parseInt(toolArgs["quantity"])
              );
              data = result;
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
            const message = contentObj.message || String(response.content);
            console.log(`AI: ${message}`);
          }
          break;
        }
      }
    } catch (error) {
      console.error("Error:", error);
    }

    // Continue the conversation
    chat();
  });
}

console.log("Chat with AI (type 'exit' or 'quit' to end)\n");
chat();
