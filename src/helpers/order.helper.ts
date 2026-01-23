import { pg } from "../databases";

class OrderHelper {
  async getOrderList(userId: number, status: string) {
    const findQuery = `
      SELECT id, status FROM orders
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

  async purchaseOrder(
    userId: number,
    products: Array<{ productId: number; quantity: number }>
  ) {
    // Start a transaction
    const client = await pg.connect();
    try {
      await client.query("BEGIN");

      // Validate all products exist and get their prices
      const productIds = products.map((p) => p.productId);
      const productResult = (
        await client.query(
          `SELECT id, price FROM products WHERE id = ANY($1::int[])`,
          [productIds]
        )
      ).rows;
      if (productResult.length !== productIds.length) {
        throw new Error("One or more products not found");
      }

      // Create order
      const orderResult = await client.query(
        `INSERT INTO orders (user_id, status, created_at)
         VALUES ($1, 'PENDING', NOW())
         RETURNING id`,
        [userId]
      );

      const orderId = orderResult.rows[0].id;

      // Create order items for all products
      const orderItems = [];

      for (const product of products) {
        const productData = productResult.find(
          (p) => Number(p.id) === product.productId
        );

        if (
          !productData ||
          productData.price === null ||
          productData.price === undefined
        ) {
          throw new Error(
            `Product ${product.productId} not found or has invalid price`
          );
        }

        const productPrice = Number(productData.price);
        if (isNaN(productPrice)) {
          throw new Error(`Invalid price for product ${product.productId}`);
        }

        const itemTotal = product.quantity * productPrice;

        await client.query(
          `INSERT INTO order_items (order_id, product_id, quantity, price_at_purchase)
           VALUES ($1, $2, $3, $4)`,
          [orderId, product.productId, product.quantity, itemTotal]
        );

        orderItems.push({
          productId: String(product.productId),
          quantity: product.quantity,
          price: itemTotal,
        });
      }

      await client.query("COMMIT");

      // Return order details
      return {
        orderId: String(orderId),
        userId: String(userId),
        total: orderItems.reduce((acc, item) => acc + item.price, 0),
        items: orderItems,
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
