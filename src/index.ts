// --- Initial setup (simple readline + customerSupportAgent, no LangGraph) ---
// import "dotenv/config";
// import * as readline from "readline";
// import { customerSupportAgent } from "./agent/customer-support-agent";
// import { ChatCompletionMessageParam } from "openai/resources/index";
// import { orderHelper, userHelper, productHelper, ragHelper } from "./helpers";

// const rl = readline.createInterface({
//   input: process.stdin,
//   output: process.stdout,
// });

// const messages: ChatCompletionMessageParam[] = [];

// function displayResponse(contentObj: any) {
//   const message = contentObj.message;
//   if (message) {
//     console.log(`AI: ${message}`);
//   }

//   // Display products (from getProductList)
//   if (contentObj["products"] && Array.isArray(contentObj["products"])) {
//     console.log("\nProducts:");
//     for (const product of contentObj["products"]) {
//       console.log(`#${product.id} - ${product.name}`);
//       if (product.description) {
//         console.log(`Description: ${product.description}`);
//       }
//       if (product.price !== undefined) {
//         console.log(`Price: $${product.price}`);
//       }
//       console.log(`--------------------------------`);
//     }
//   }

//   // Display orders list (from getOrderList)
//   if (contentObj["orders"] && Array.isArray(contentObj["orders"])) {
//     console.log("\nOrders:");
//     for (const order of contentObj["orders"]) {
//       console.log(`Order ID: ${order.id}`);
//       if (order.status) {
//         console.log(`Status: ${order.status}`);
//       }
//       if (
//         order.total !== undefined &&
//         order.total !== null &&
//         !isNaN(order.total)
//       ) {
//         console.log(`Total: $${order.total}`);
//       }
//       console.log(`--------------------------------`);
//     }
//   }

//   // Display order details (from getOrderDetails or purchaseOrder)
//   if (contentObj["order"]) {
//     const order = contentObj["order"];
//     console.log("\nOrder:");
//     if (order.orderId) {
//       console.log(`Order ID: ${order.orderId}`);
//     } else if (order.id) {
//       console.log(`Order ID: ${order.id}`);
//     }
//     if (order.status) {
//       console.log(`Status: ${order.status}`);
//     }
//     if (
//       order.total !== undefined &&
//       order.total !== null &&
//       !isNaN(order.total)
//     ) {
//       console.log(`Total: $${order.total}`);
//     }

//     // Display order items if available
//     if (order.items && Array.isArray(order.items)) {
//       console.log("\nOrder Items:");
//       for (const item of order.items) {
//         if (item.productId) {
//           console.log(`  Product ID: ${item.productId}`);
//         }
//         if (item.quantity !== undefined) {
//           console.log(`  Quantity: ${item.quantity}`);
//         }
//         if (item.price !== undefined) {
//           console.log(`  Price: $${item.price}`);
//         }
//         if (item.product_name) {
//           console.log(`  Product Name: ${item.product_name}`);
//         }
//         console.log(`  --------------------------------`);
//       }
//     }
//     console.log(`--------------------------------`);
//   }
// }

// async function chat() {
//   rl.question("\nYou: ", async (userInput) => {
//     if (
//       userInput.toLowerCase() === "exit" ||
//       userInput.toLowerCase() === "quit"
//     ) {
//       console.log("\nGoodbye!");
//       rl.close();
//       return;
//     }

//     // Add system prompt at the start of conversation
//     if (messages.length === 0) {
//       messages.push({
//         role: "system",
//         content:
//           "You are a helpful customer support agent. Assist users with their orders and provide friendly, professional support. You have access to tools: getOrderList (to retrieve all orders), getOrderDetails (requires orderId parameter to get specific order details), getProductList (to show available products), purchaseOrder (requires userId, productId, and quantity to place an order), and searchRefundPolicy (ONLY use for refund/cancellation policy questions - searches the refund policy document). Use these tools proactively when users ask about their orders, want to purchase products, or have questions about refunds/cancellations.",
//       });
//     }

//     const [userRow] = (await userHelper.getUserDetails(1)).rows;
//     const userDetails = userRow
//       ? `User Details - ID: ${userRow.id}, Name: ${userRow.name}, Email: ${userRow.email}\n\n${userInput}`
//       : userInput;

//     // Add user message to conversation
//     messages.push({
//       role: "user",
//       content: userDetails,
//     });

//     try {
//       console.log("\nAI: Thinking...");
//       let latCalledTool = "default";
//       // Call the agent with default tool
//       while (true) {
//         const response = await customerSupportAgent.call(
//           messages,
//           latCalledTool
//         );
//         if (response.tool_calls && response.tool_calls.length > 0) {
//           // Process only the first tool call per turn to avoid multiple parallel tool calls
//           const toolCall = response.tool_calls[0];
//           if (toolCall.type === "function") {
//             const tool = toolCall.function.name;
//             const toolArgs = JSON.parse(toolCall.function.arguments);
//             let data = null;
//             if (tool === "getOrderList") {
//               const [row] = (
//                 await orderHelper.getOrderList(
//                   toolArgs["userId"],
//                   toolArgs["status"]
//                 )
//               ).rows;
//               data = row;
//             } else if (tool === "getOrderDetails") {
//               const [row] = (
//                 await orderHelper.getOrderDetails(toolArgs["orderId"])
//               ).rows;
//               data = row;
//             } else if (tool === "getProductList") {
//               const rows = (await productHelper.getProductList()).rows;
//               data = rows;
//             } else if (tool === "purchaseOrder") {
//               const products = (toolArgs["products"] || []).map((p: any) => ({
//                 productId: parseInt(p.productId),
//                 quantity: parseInt(p.quantity),
//               }));
//               const result = await orderHelper.purchaseOrder(
//                 parseInt(toolArgs["userId"]),
//                 products
//               );
//               data = result;
//             } else if (tool === "searchRefundPolicy") {
//               console.log("Searching refund policy...");
//               const results = await ragHelper.searchRefundPolicy(
//                 toolArgs["query"]
//               );
//               data = results;
//             }
//             latCalledTool = tool;
//             // Send only this tool call so the API expects a single tool result
//             messages.push({
//               ...response,
//               tool_calls: [toolCall],
//             });
//             messages.push({
//               role: "tool",
//               tool_call_id: toolCall.id,
//               content: JSON.stringify(data),
//             });
//           }
//         } else {
//           // No more tool calls, break the loop and display the response
//           if (response.content) {
//             const contentObj =
//               typeof response.content === "string"
//                 ? JSON.parse(response.content)
//                 : response.content;
//             displayResponse(contentObj);
//           }
//           break;
//         }
//       }
//     } catch (error) {
//       console.error("Error:", error);
//     }

//     // Continue the conversation
//     chat();
//   });
// }

// console.log("Chat with AI (type 'exit' or 'quit' to end)\n");
// chat();
