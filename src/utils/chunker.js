// const CONSTANTS = require('../config/constants');
import { CHUNK_SIZE, CHUNK_OVERLAP } from "../config/constanst.js";

class Chunker {
    chunkContent(content, source, type, chunkSize = CHUNK_SIZE, overlap = CHUNK_OVERLAP) {
        if (!content || content.trim().length === 0) {
            return [];
        }

        // Clean the content
        const cleanContent = content.replace(/\s+/g, ' ').trim();

        // Split into sentences (preserve context)
        const sentences = cleanContent.split(/(?<=[.!?])\s+/).filter(s => s.trim().length > 0);

        const chunks = [];
        let currentChunk = '';
        let currentLength = 0;

        for (const sentence of sentences) {
            const sentenceLength = sentence.length;

            if (currentLength + sentenceLength > chunkSize && currentChunk.length > 0) {
                // Save current chunk
                chunks.push({
                    content: currentChunk.trim(),
                    source: source,
                    type: type,
                    length: currentLength,
                    tokens: this.estimateTokens(currentChunk)
                });

                // Start new chunk with overlap
                const words = currentChunk.split(' ');
                const overlapWords = words.slice(-Math.floor(words.length * 0.2)); // 20% overlap
                currentChunk = overlapWords.join(' ') + ' ' + sentence;
                currentLength = currentChunk.length;
            } else {
                currentChunk += (currentChunk ? ' ' : '') + sentence;
                currentLength = currentChunk.length;
            }
        }

        // Add the last chunk
        if (currentChunk.trim().length > 0) {
            chunks.push({
                content: currentChunk.trim(),
                source: source,
                type: type,
                length: currentChunk.length,
                tokens: this.estimateTokens(currentChunk)
            });
        }

        return chunks;
    }

    estimateTokens(text) {
        // Rough estimation: 1 token ≈ 4 characters
        return Math.ceil(text.length / 4);
    }

    smartChunk(content, source, type) {
        // Alternative chunking strategy for structured content
        if (type === '.json' || content.includes('\n\n')) {
            const sections = content.split('\n\n');
            const chunks = [];

            for (const section of sections) {
                if (section.trim().length > 50) { // Only chunk substantial sections
                    const sectionChunks = this.chunkContent(section, source, type, 300, 30);
                    chunks.push(...sectionChunks);
                }
            }

            return chunks;
        }

        return this.chunkContent(content, source, type);
    }
}

// ✅ Export as ES module
export default new Chunker();
