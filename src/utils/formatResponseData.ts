export type ResponseData = Record<string, unknown> | unknown[] | undefined;

/**
 * Formats tool/agent response data for customer-facing display (no raw JSON).
 */
export function formatResponseData(data: ResponseData): string {
  if (data == null) return "";

  const lines: string[] = [];

  if (Array.isArray(data)) {
    const first = data[0];
    if (first != null && typeof first === "object" && !Array.isArray(first)) {
      const obj = first as Record<string, unknown>;
      if ("content" in obj && typeof obj.content === "string") {
        lines.push("Policy (excerpts):");
        for (const item of data as Record<string, unknown>[]) {
          const content = item.content;
          if (content != null && String(content).trim() !== "") {
            lines.push(`  ${String(content).trim()}`);
            lines.push("  —");
          }
        }
        if (lines.length > 1) lines.pop();
        return lines.join("\n");
      }
      if ("name" in obj && ("price" in obj || "description" in obj)) {
        lines.push("Products:");
        for (const item of data as Record<string, unknown>[]) {
          const name = item.name ?? item.id ?? "—";
          const price = item.price != null ? `$${Number(item.price)}` : "";
          const desc = item.description ? ` • ${String(item.description)}` : "";
          lines.push(
            `  #${item.id ?? "—"} ${name}${price ? ` ${price}` : ""}${desc}`
          );
        }
        return lines.join("\n");
      }
      if ("status" in obj && ("id" in obj || "orderId" in obj)) {
        lines.push("Orders:");
        for (const order of data as Record<string, unknown>[]) {
          const id = order.id ?? order.orderId ?? "—";
          const status = order.status ? ` • ${order.status}` : "";
          const total =
            order.total != null && !Number.isNaN(Number(order.total))
              ? ` • $${Number(order.total)}`
              : "";
          lines.push(`  Order #${id}${status}${total}`);
        }
        return lines.join("\n");
      }
    }
    return data.map((item, i) => `${i + 1}. ${String(item)}`).join("\n");
  }

  const obj = data as Record<string, unknown>;

  if ("items" in obj && Array.isArray(obj.items)) {
    lines.push("Order:");
    lines.push(
      `  Order #${obj.id ?? obj.orderId ?? "—"} • ${obj.status ?? ""}`
    );
    if (obj.total != null && !Number.isNaN(Number(obj.total))) {
      lines.push(`  Total: $${Number(obj.total)}`);
    }
    lines.push("  Items:");
    for (const item of obj.items as Record<string, unknown>[]) {
      const qty = item.quantity ?? 1;
      const name = item.product_name ?? `Product #${item.productId ?? "—"}`;
      const price = item.price != null ? `$${Number(item.price)}` : "";
      lines.push(`    ${qty}x ${name} ${price}`);
    }
    return lines.join("\n");
  }

  if ("status" in obj && ("id" in obj || "orderId" in obj)) {
    const id = obj.id ?? obj.orderId ?? "—";
    const status = obj.status ? ` ${obj.status}` : "";
    const total =
      obj.total != null && !Number.isNaN(Number(obj.total))
        ? ` • Total: $${Number(obj.total)}`
        : "";
    return `Order #${id}${status}${total}`;
  }

  if ("name" in obj && ("price" in obj || "description" in obj)) {
    const name = obj.name ?? obj.id ?? "—";
    const price = obj.price != null ? `$${Number(obj.price)}` : "";
    const desc = obj.description ? ` • ${String(obj.description)}` : "";
    return `#${obj.id ?? "—"} ${name} ${price}${desc}`;
  }

  if ("content" in obj && typeof obj.content === "string") {
    return obj.content;
  }

  return Object.entries(obj)
    .filter(([, v]) => v != null && v !== "")
    .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : v}`)
    .join("\n");
}

const SECTION_LABELS: Record<string, string> = {
  order: "Orders / order details",
  refund: "Refund & cancellation policy",
  product: "Products",
};

/**
 * Formats accumulated specialist data (order, refund, product) into one readable message.
 */
export function formatAccumulatedData(
  acc: Record<string, unknown> | undefined
): string {
  if (!acc || Object.keys(acc).length === 0) return "";
  const parts: string[] = [];
  for (const [key, value] of Object.entries(acc)) {
    const label = SECTION_LABELS[key] ?? key;
    const formatted = formatResponseData(
      value as Record<string, unknown> | unknown[] | undefined
    );
    if (formatted) {
      parts.push(`**${label}**\n${formatted}`);
    }
  }
  return parts.join("\n\n");
}
