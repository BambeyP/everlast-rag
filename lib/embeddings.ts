import { OpenAIEmbeddings } from "@langchain/openai";

let _embeddings: OpenAIEmbeddings | null = null;

// Lazy initialization of OpenAI embeddings
export function getEmbeddings(): OpenAIEmbeddings {
  if (_embeddings) {
    return _embeddings;
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("Missing OPENAI_API_KEY environment variable");
  }

  _embeddings = new OpenAIEmbeddings({
    openAIApiKey: apiKey,
    modelName: "text-embedding-3-small",
    stripNewLines: true,
  });

  return _embeddings;
}

// Export embeddings getter for backwards compatibility
export const embeddings = new Proxy({} as OpenAIEmbeddings, {
  get(_, prop) {
    return getEmbeddings()[prop as keyof OpenAIEmbeddings];
  },
});

// Batch size for embedding operations to respect rate limits
export const EMBEDDING_BATCH_SIZE = 20;

// Generate embeddings for a single text
export async function generateEmbedding(text: string): Promise<number[]> {
  const result = await getEmbeddings().embedQuery(text);
  return result;
}

// Generate embeddings for multiple texts in batches
export async function generateEmbeddings(texts: string[]): Promise<number[][]> {
  const results: number[][] = [];
  const emb = getEmbeddings();
  
  for (let i = 0; i < texts.length; i += EMBEDDING_BATCH_SIZE) {
    const batch = texts.slice(i, i + EMBEDDING_BATCH_SIZE);
    const batchEmbeddings = await emb.embedDocuments(batch);
    results.push(...batchEmbeddings);
  }
  
  return results;
}
