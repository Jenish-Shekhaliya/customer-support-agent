import { pg } from "../databases";

class OrderHelper {
  async getOrderList(userId: number, status: string) {
    const findQuery = `
      SELECT * FROM orders
      WHERE user_id = $1 AND status = $2
    `;
    return pg.query(findQuery, [userId, status]);
  }

  async getOrderDetails(orderId: number) {
    const findQuery = `
      SELECT 
        order_items.*,
        products.name as product_name,
        products.price as product_price
      FROM 
        order_items
      LEFT JOIN 
        products 
      ON 
        order_items.product_id = products.id
      WHERE 
        order_items.order_id = $1
    `;
    return pg.query(findQuery, [orderId]);
  }

  async purchaseOrder(userId: number, productId: number, quantity: number) {
    // Start a transaction
    const client = await pg.connect();
    try {
      await client.query("BEGIN");

      // Get product price
      const productResult = await client.query(
        "SELECT price FROM products WHERE id = $1",
        [productId]
      );

      if (productResult.rows.length === 0) {
        throw new Error("Product not found");
      }

      const productPrice = productResult.rows[0].price;
      const total = productPrice * quantity;

      // Create order
      const orderResult = await client.query(
        `INSERT INTO orders (user_id, status, total, created_at)
         VALUES ($1, 'PENDING', $2, NOW())
         RETURNING id`,
        [userId, total]
      );

      const orderId = orderResult.rows[0].id;

      // Create order item
      await client.query(
        `INSERT INTO order_items (order_id, product_id, quantity, price)
         VALUES ($1, $2, $3, $4)`,
        [orderId, productId, quantity, productPrice]
      );

      await client.query("COMMIT");

      // Return order details
      return {
        orderId: String(orderId),
        userId: String(userId),
        productId: String(productId),
        quantity,
        total,
        status: "PENDING",
      };
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }
}

export const orderHelper = new OrderHelper();
