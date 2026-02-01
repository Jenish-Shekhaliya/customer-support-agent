import { pg } from "../databases";
import OpenAI from "openai";
import { OPENAI_CONFIG } from "../configs";

const EMBEDDING_MODEL = "text-embedding-3-small";
const EMBEDDING_DIMENSION = 1536;
const MAX_SEARCH_RESULTS = 5;
const MIN_SIMILARITY = 0.5;

export interface MemoryResult {
  id: number;
  content: string;
  similarity: number;
  createdAt?: Date;
}

class MemoryHelper {
  private openai: OpenAI;

  constructor() {
    this.openai = new OpenAI({ apiKey: OPENAI_CONFIG.API_KEY });
  }

  async generateEmbedding(text: string): Promise<number[]> {
    const response = await this.openai.embeddings.create({
      model: EMBEDDING_MODEL,
      input: text,
      dimensions: EMBEDDING_DIMENSION,
    });
    return response.data[0].embedding;
  }

  /**
   * Persist a memory for a user (e.g. after a turn: user message + assistant reply).
   */
  async saveMemory(userId: number, content: string): Promise<void> {
    if (!content || content.trim().length === 0) return;
    const embedding = await this.generateEmbedding(content.trim());
    const embeddingString = `[${embedding.join(",")}]`;
    await pg.query(
      `INSERT INTO user_memories (user_id, content, embedding)
       VALUES ($1, $2, $3::vector)`,
      [userId, content.trim(), embeddingString]
    );
  }

  /**
   * Semantic search over a user's memories. Returns top-k by similarity.
   */
  async searchMemories(
    userId: number,
    query: string,
    limit: number = MAX_SEARCH_RESULTS
  ): Promise<MemoryResult[]> {
    if (!query || query.trim().length === 0) return [];
    const embedding = await this.generateEmbedding(query.trim());
    const embeddingString = `[${embedding.join(",")}]`;
    const result = await pg.query(
      `SELECT id, content, created_at,
              1 - (embedding <=> $1::vector) as similarity
       FROM user_memories
       WHERE user_id = $2
         AND (1 - (embedding <=> $1::vector)) >= $3
       ORDER BY embedding <=> $1::vector
       LIMIT $4`,
      [embeddingString, userId, MIN_SIMILARITY, limit]
    );
    return result.rows.map((row) => ({
      id: row.id,
      content: row.content,
      similarity: parseFloat(row.similarity),
      createdAt: row.created_at,
    }));
  }
}

export const memoryHelper = new MemoryHelper();
