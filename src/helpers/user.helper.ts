import { pg } from "../databases";

class UserHelper {
  async getUserDetails(userId: number) {
    const findQuery = `
            SELECT * FROM users
            WHERE id = $1
        `;
    return pg.query(findQuery, [userId]);
  }
}

export const userHelper = new UserHelper();
