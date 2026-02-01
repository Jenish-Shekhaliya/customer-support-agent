import { pg } from "../databases";
import OpenAI from "openai";
import { OPENAI_CONFIG } from "../configs";

const EMBEDDING_MODEL = "text-embedding-3-small";
const EMBEDDING_DIMENSION = 1536;
const SIMILARITY_THRESHOLD = 0.7; // Minimum cosine similarity (1 - distance)
const MAX_RESULTS = 5; // Maximum number of chunks to return

class RAGHelper {
  private openai: OpenAI;

  constructor() {
    this.openai = new OpenAI({ apiKey: OPENAI_CONFIG.API_KEY });
  }

  /**
   * Generate embedding for a query text
   */
  async generateQueryEmbedding(query: string): Promise<number[]> {
    try {
      const response = await this.openai.embeddings.create({
        model: EMBEDDING_MODEL,
        input: query,
        dimensions: EMBEDDING_DIMENSION,
      });

      return response.data[0].embedding;
    } catch (error) {
      console.error("Error generating query embedding:", error);
      throw error;
    }
  }

  /**
   * Perform semantic search on RAG documents
   * Uses cosine distance (1 - cosine similarity) for pgvector
   */
  async searchRefundPolicy(query: string, limit: number = MAX_RESULTS) {
    try {
      // Generate embedding for the query
      const queryEmbedding = await this.generateQueryEmbedding(query);
      const embeddingString = `[${queryEmbedding.join(",")}]`;

      // Perform vector similarity search using cosine distance
      // <=> operator returns cosine distance (0 = identical, 2 = opposite)
      // We want results with distance < (1 - threshold), meaning similarity > threshold
      const searchQuery = `
        SELECT 
          id,
          source,
          doc_type,
          chunk_index,
          content,
          1 - (embedding <=> $1::vector) as similarity
        FROM rag_documents
        WHERE doc_type = 'refund_policy'
        ORDER BY embedding <=> $1::vector
        LIMIT $2
      `;

      const result = await pg.query(searchQuery, [embeddingString, limit]);
      return result.rows.map((row) => ({
        id: row.id,
        source: row.source,
        docType: row.doc_type,
        chunkIndex: row.chunk_index,
        content: row.content,
        similarity: parseFloat(row.similarity),
      }));
    } catch (error) {
      console.error("Error performing semantic search:", error);
      throw error;
    }
  }
}

export const ragHelper = new RAGHelper();
