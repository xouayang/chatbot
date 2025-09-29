// aiLoader.js
import { pipeline } from "@xenova/transformers";
import { AI_MODELS } from "../config/constanst.js";

class AILoader {
  constructor() {
    this.questionAnswerer = null;
    this.isInitialized = false;
  }

  async initialize() {
    if (this.isInitialized) return;

    console.log("🧠 Loading AI models...");

    try {
      // Load question-answering model
      this.questionAnswerer = await pipeline(
        "question-answering",
        AI_MODELS.QA
      );

      this.isInitialized = true;
      console.log("✅ AI models loaded successfully");
    } catch (error) {
      console.error("❌ Failed to load AI models:", error);
      throw error;
    }
  }

  getQA() {
    if (!this.isInitialized) {
      throw new Error("AI models not initialized. Call initialize() first.");
    }
    return this.questionAnswerer;
  }

  isReady() {
    return this.isInitialized;
  }
}

// ✅ Default export (like `module.exports = new AILoader()`)
export default new AILoader();
