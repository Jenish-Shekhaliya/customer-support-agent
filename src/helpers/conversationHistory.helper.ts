import { pg } from "../databases";
import OpenAI from "openai";
import { OPENAI_CONFIG } from "../configs";

const EMBEDDING_MODEL = "text-embedding-3-small";
const EMBEDDING_DIMENSION = 1536;
const MIN_SIMILARITY = 0.5;

export interface ConversationMessage {
  id: number;
  conversationId: string;
  userId: number;
  role: string;
  content: string;
  createdAt: Date;
}

export interface ConversationSearchResult {
  id: number;
  content: string;
  role: string;
  similarity: number;
  createdAt: Date;
}

class ConversationHistoryHelper {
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
   * Persist a single message for a conversation (user or assistant).
   */
  async saveMessage(
    conversationId: string,
    userId: number,
    role: "user" | "assistant",
    content: string
  ): Promise<void> {
    if (!content || content.trim().length === 0) return;
    const embedding = await this.generateEmbedding(content.trim());
    const embeddingString = `[${embedding.join(",")}]`;
    await pg.query(
      `INSERT INTO conversation_history (conversation_id, user_id, role, content, embedding)
       VALUES ($1, $2, $3, $4, $5::vector)`,
      [conversationId, userId, role, content.trim(), embeddingString]
    );
  }

  /**
   * Get all messages for a conversation, ordered by created_at.
   */
  async getMessages(
    conversationId: string
  ): Promise<ConversationMessage[]> {
    const result = await pg.query(
      `SELECT id, conversation_id AS "conversationId", user_id AS "userId", role, content, created_at AS "createdAt"
       FROM conversation_history
       WHERE conversation_id = $1
       ORDER BY created_at ASC`,
      [conversationId]
    );
    return result.rows;
  }

  /**
   * Semantic search within a single conversation. Returns top-k by similarity.
   */
  async searchInConversation(
    conversationId: string,
    query: string,
    limit: number = 5
  ): Promise<ConversationSearchResult[]> {
    if (!query || query.trim().length === 0) return [];
    const embedding = await this.generateEmbedding(query.trim());
    const embeddingString = `[${embedding.join(",")}]`;
    const result = await pg.query(
      `SELECT id, content, role, created_at AS "createdAt",
              1 - (embedding <=> $1::vector) AS similarity
       FROM conversation_history
       WHERE conversation_id = $2
         AND embedding IS NOT NULL
         AND (1 - (embedding <=> $1::vector)) >= $3
       ORDER BY embedding <=> $1::vector
       LIMIT $4`,
      [embeddingString, conversationId, MIN_SIMILARITY, limit]
    );
    return result.rows.map((row) => ({
      id: row.id,
      content: row.content,
      role: row.role,
      similarity: parseFloat(row.similarity),
      createdAt: row.createdAt,
    }));
  }
}

export const conversationHistoryHelper = new ConversationHistoryHelper();
