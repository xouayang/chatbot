// documentService.js
import fileProcessor from "./fileProcessor.js";
import chunker from "../utils/chunker.js"; // ✅ fixed typo: chunder → chunker

class DocumentService {
  constructor() {
    this.processedChunks = [];
  }

  async processDirectory(directoryPath) {
    const chunks = await fileProcessor.processDirectory(directoryPath);
    this.processedChunks = chunks;
    return chunks;
  }

  async processFile(filePath, originalName) {
    const chunks = await fileProcessor.processFile(filePath, originalName);
    this.processedChunks.push(...chunks);
    return chunks;
  }

  async processUploadedFile(fileBuffer, originalName, extension) {
    const chunks = await fileProcessor.processBuffer(
      fileBuffer,
      originalName,
      extension
    );
    this.processedChunks.push(...chunks);
    return chunks;
  }

  getChunks() {
    return this.processedChunks;
  }

  getChunkCount() {
    return this.processedChunks.length;
  }

  searchChunks(query) {
    const results = [];
    const queryLower = query.toLowerCase();

    this.processedChunks.forEach((chunk) => {
      if (chunk.content.toLowerCase().includes(queryLower)) {
        results.push({
          content: chunk.content,
          source: chunk.source,
          relevance: this.calculateRelevance(chunk.content, query),
        });
      }
    });

    return results.sort((a, b) => b.relevance - a.relevance);
  }

  calculateRelevance(content, query) {
    const contentLower = content.toLowerCase();
    const queryLower = query.toLowerCase();
    let score = 0;

    if (contentLower.includes(queryLower)) score += 10;

    const words = queryLower.split(" ");
    words.forEach((word) => {
      if (word.length > 3 && contentLower.includes(word)) {
        score += 5;
      }
    });

    return score;
  }

  clearChunks() {
    this.processedChunks = [];
  }
}

// ✅ Default export (instead of module.exports)
export default new DocumentService();
