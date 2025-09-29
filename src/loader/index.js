// initializer.js
import documentLoader from "./documentLoader.js";
import aiLoader from "./aiLoader.js";

export async function initializeLoaders() {
  console.log("🚀 Initializing application loaders...");

  try {
    // Initialize AI first
    await aiLoader.initialize();

    // Then load documents
    const documents = await documentLoader.loadAllDocuments();

    console.log("✅ All loaders initialized successfully");
    console.log(`📚 Loaded ${documents.length} document chunks`);

    return {
      ai: aiLoader.getQA(), // ✅ fixed: aiLoader exposes getQA()
      documents,
    };
  } catch (error) {
    console.error("❌ Failed to initialize loaders:", error);
    throw error;
  }
}
