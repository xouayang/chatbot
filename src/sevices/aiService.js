// aiService.js
import aiLoader from "../loader/aiLoader.js";
import natural from "natural";
import { MIN_CONFIDENCE } from "../config/constanst.js";

class AIService {
  constructor() {
    this.tokenizer = new natural.WordTokenizer();
    this.tfidf = new natural.TfIdf();
  }

  async answerQuestion(question, documents) {
    if (!aiLoader.isReady()) {
      throw new Error("AI service not initialized");
    }

    const questionAnswerer = aiLoader.getQA();
    let bestAnswer = null;
    let bestScore = 0;
    let sourceDocument = "";
    let method = "";

    // Strategy 1: AI-powered question answering
    for (const doc of documents) {
      try {
        if (doc.content.length < 10) continue; // Skip very short chunks

        const result = await questionAnswerer(question, doc.content);

        if (result.score > bestScore && result.score > MIN_CONFIDENCE) {
          bestScore = result.score;
          bestAnswer = result.answer;
          sourceDocument = doc.source;
          method = "ai_qa";
        }
      } catch (error) {
        console.warn("AI processing warning for chunk:", error.message);
        continue;
      }
    }

    // Strategy 2: TF-IDF fallback
    if (!bestAnswer) {
      const result = await this.tfidfSearch(question, documents);
      if (result) {
        bestAnswer = result.answer;
        bestScore = result.score;
        sourceDocument = result.source;
        method = "tfidf";
      }
    }

    // Strategy 3: Simple keyword matching
    if (!bestAnswer) {
      const result = await this.keywordSearch(question, documents);
      if (result) {
        bestAnswer = result.answer;
        bestScore = result.score;
        sourceDocument = result.source;
        method = "keyword";
      }
    }

    return bestAnswer
      ? {
          answer: this.cleanAnswer(bestAnswer),
          confidence: bestScore,
          source: sourceDocument,
          method: method,
        }
      : null;
  }

  async tfidfSearch(question, documents) {
    // Build TF-IDF model
    this.tfidf = new natural.TfIdf();
    documents.forEach((doc) => this.tfidf.addDocument(doc.content));

    const questionKeywords = this.tokenizer.tokenize(question.toLowerCase());
    let bestDocIndex = -1;
    let bestScore = 0;

    this.tfidf.tfidfs(questionKeywords, (i, measure) => {
      if (measure > bestScore) {
        bestScore = measure;
        bestDocIndex = i;
      }
    });

    if (bestDocIndex >= 0 && bestScore > 0.1) {
      return {
        answer: documents[bestDocIndex].content.substring(0, 300) + "...",
        score: bestScore,
        source: documents[bestDocIndex].source,
      };
    }

    return null;
  }

  async keywordSearch(question, documents) {
    const keywords = this.tokenizer
      .tokenize(question.toLowerCase())
      .filter((word) => word.length > 3);

    if (keywords.length === 0) return null;

    for (const doc of documents) {
      const contentLower = doc.content.toLowerCase();
      let matches = 0;

      keywords.forEach((keyword) => {
        if (contentLower.includes(keyword)) {
          matches++;
        }
      });

      if (matches >= keywords.length * 0.5) {
        // At least 50% keyword match
        return {
          answer: doc.content.substring(0, 300) + "...",
          score: matches / keywords.length,
          source: doc.source,
        };
      }
    }

    return null;
  }

  cleanAnswer(answer) {
    return answer.replace(/\s+/g, " ").replace(/\n+/g, " ").trim();
  }

  isReady() {
    return aiLoader.isReady();
  }
}

// ✅ Default export instead of module.exports
export default new AIService();
