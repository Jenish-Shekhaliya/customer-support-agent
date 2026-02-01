import { pg } from "../databases";
import { summarizePersonality } from "../utils/summarizer";
import { countTokensForText } from "../utils/tokenCount";

const PERSONALITY_SEPARATOR = "\n\n---\n\n";

class UserHelper {
  async getUserDetails(userId: number) {
    const findQuery = `
            SELECT * FROM users
            WHERE id = $1
        `;
    return pg.query(findQuery, [userId]);
  }

  /**
   * Get user_personality text for a user (null if not set).
   */
  async getPersonality(userId: number): Promise<string | null> {
    const result = await pg.query(
      `SELECT user_personality FROM users WHERE id = $1`,
      [userId]
    );
    const value = result.rows[0]?.user_personality;
    return value != null && String(value).trim().length > 0
      ? String(value).trim()
      : null;
  }

  /**
   * Set user_personality to the given text.
   */
  async updatePersonality(userId: number, personality: string | null): Promise<void> {
    await pg.query(
      `UPDATE users SET user_personality = $1 WHERE id = $2`,
      [personality ?? "", userId]
    );
  }

  /**
   * Append new personality content. If total exceeds tokenThreshold, summarize to key points then update.
   */
  async appendPersonalityOrSummarize(
    userId: number,
    addition: string,
    tokenThreshold: number
  ): Promise<void> {
    if (!addition || addition.trim().length === 0) return;
    const current = await this.getPersonality(userId);
    const combined = current
      ? `${current}${PERSONALITY_SEPARATOR}${addition.trim()}`
      : addition.trim();
    const tokens = countTokensForText(combined);
    if (tokens <= tokenThreshold) {
      await this.updatePersonality(userId, combined);
      return;
    }
    const summarized = await summarizePersonality(combined);
    await this.updatePersonality(userId, summarized || combined);
  }
}

export const userHelper = new UserHelper();
