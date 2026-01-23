import { pg } from "../databases";

class ProductHelper {
  async getProductList() {
    const findQuery = `
      SELECT * FROM products
      ORDER BY name
    `;
    return pg.query(findQuery);
  }
}

export const productHelper = new ProductHelper();
