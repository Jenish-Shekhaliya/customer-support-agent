import "dotenv/config";
import * as fs from "fs";
import * as path from "path";
import pdf from "pdf-parse";
import OpenAI from "openai";
import { pg } from "../databases";
import { OPENAI_CONFIG } from "../configs";

const CHUNK_SIZE = 1000; // characters per chunk
const CHUNK_OVERLAP = 200; // characters overlap between chunks
const EMBEDDING_MODEL = "text-embedding-3-small";
const EMBEDDING_DIMENSION = 1536;

interface Chunk {
  text: string;
  index: number;
}

/**
 * Split text into sentences
 */
function splitIntoSentences(text: string): string[] {
  // Split on sentence endings, keeping the punctuation
  return text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

/**
 * Chunk text with overlap, trying to split on sentence boundaries
 */
function chunkText(text: string): Chunk[] {
  const chunks: Chunk[] = [];
  const sentences = splitIntoSentences(text);

  let currentChunk: string[] = [];
  let currentLength = 0;
  let chunkIndex = 0;

  for (const sentence of sentences) {
    const sentenceLength = sentence.length + 1; // +1 for space

    // If adding this sentence would exceed chunk size, save current chunk
    if (
      currentLength + sentenceLength > CHUNK_SIZE &&
      currentChunk.length > 0
    ) {
      chunks.push({
        text: currentChunk.join(" ").trim(),
        index: chunkIndex++,
      });

      // Start new chunk with overlap from previous chunk
      // Take last few sentences that fit within overlap size
      const overlapSentences: string[] = [];
      let overlapLength = 0;

      for (let i = currentChunk.length - 1; i >= 0; i--) {
        const sent = currentChunk[i];
        if (overlapLength + sent.length + 1 <= CHUNK_OVERLAP) {
          overlapSentences.unshift(sent);
          overlapLength += sent.length + 1;
        } else {
          break;
        }
      }

      currentChunk = [...overlapSentences, sentence];
      currentLength = overlapLength + sentenceLength;
    } else {
      currentChunk.push(sentence);
      currentLength += sentenceLength;
    }
  }

  // Add the last chunk if it has content
  if (currentChunk.length > 0) {
    chunks.push({
      text: currentChunk.join(" ").trim(),
      index: chunkIndex,
    });
  }

  return chunks;
}

/**
 * Generate embedding for a text chunk
 */
async function generateEmbedding(
  openai: OpenAI,
  text: string
): Promise<number[]> {
  try {
    const response = await openai.embeddings.create({
      model: EMBEDDING_MODEL,
      input: text,
      dimensions: EMBEDDING_DIMENSION,
    });

    return response.data[0].embedding;
  } catch (error) {
    console.error("Error generating embedding:", error);
    throw error;
  }
}

/**
 * Store chunk and embedding in database
 */
async function storeChunk(
  source: string,
  docType: string,
  chunkIndex: number,
  content: string,
  embedding: number[]
): Promise<void> {
  try {
    // For pgvector, we need to format the embedding as a string representation
    // The vector type expects format: [0.1,0.2,0.3,...]
    const embeddingString = `[${embedding.join(",")}]`;

    await pg.query(
      `INSERT INTO rag_documents (source, doc_type, chunk_index, content, embedding)
       VALUES ($1, $2, $3, $4, $5::vector)`,
      [source, docType, chunkIndex, content, embeddingString]
    );
  } catch (error) {
    console.error(`Error storing chunk ${chunkIndex}:`, error);
    throw error;
  }
}

/**
 * Main ingestion function
 */
async function ingestDocument() {
  const pdfPath = path.join(
    __dirname,
    "../data/Refund_and_Cancellation_Policy.pdf"
  );
  const source = "refund_policy.pdf";
  const docType = "refund_policy";

  console.log("Starting document ingestion...");
  console.log(`Reading PDF: ${pdfPath}`);

  // Read PDF file
  const dataBuffer = fs.readFileSync(pdfPath);

  // Parse PDF
  console.log("Parsing PDF...");
  const pdfData = await pdf(dataBuffer);
  const text = pdfData.text;

  if (!text || text.trim().length === 0) {
    throw new Error("No text extracted from PDF");
  }

  console.log(`Extracted ${text.length} characters from PDF`);

  // Chunk the text
  console.log("Chunking text...");
  const chunks = chunkText(text);
  console.log(`Created ${chunks.length} chunks`);

  // Initialize OpenAI client
  const openai = new OpenAI({ apiKey: OPENAI_CONFIG.API_KEY });

  // Process chunks and generate embeddings
  console.log("Generating embeddings and storing in database...");
  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    console.log(`Processing chunk ${i + 1}/${chunks.length}...`);

    // Generate embedding
    const embedding = await generateEmbedding(openai, chunk.text);

    // Store in database
    await storeChunk(source, docType, chunk.index, chunk.text, embedding);

    // Small delay to avoid rate limiting
    if (i < chunks.length - 1) {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }

  console.log(
    `\n✅ Successfully ingested ${chunks.length} chunks from ${source}`
  );
  console.log("Document ingestion complete!");
}

// Run the ingestion
ingestDocument()
  .then(() => {
    console.log("\nIngestion process completed successfully");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n❌ Error during ingestion:", error);
    process.exit(1);
  });
