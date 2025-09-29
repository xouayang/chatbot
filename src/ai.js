// src/ai.js
import { pipeline } from "@xenova/transformers";

let embedder = null;

export async function initAI() {
  console.log("Loading embedding model...");
  embedder = await pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2");
  console.log("Embedding model loaded!");
}

export async function getEmbedding(text) {
  if (!embedder) throw new Error("AI not initialized");
  const result = await embedder(text, { pooling: "mean", normalize: true });
  return result.data[0]; // 1D array vector
}
