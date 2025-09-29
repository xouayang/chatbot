// documentLoader.js
import fs from "fs/promises"; // use fs/promises directly
import path from "path";
import documentService from "../sevices/documentService.js";
import { PATHS } from "../config/constanst.js";

class DocumentLoader {
  constructor() {
    this.processedDocuments = [];
  }

  async loadAllDocuments() {
    console.log("📂 Loading documents from:", PATHS.DOCUMENTS);

    try {
      // Ensure directories exist
      await this.ensureDirectoryExists(PATHS.DOCUMENTS);
      await this.ensureDirectoryExists(PATHS.UPLOADS);
      await this.ensureDirectoryExists(PATHS.TEMP);

      const documents = await documentService.processDirectory(PATHS.DOCUMENTS);
      this.processedDocuments = documents;

      return documents;
    } catch (error) {
      console.error("❌ Error loading documents:", error);
      return [];
    }
  }

  async loadSingleDocument(filePath, originalName) {
    try {
      const chunks = await documentService.processFile(filePath, originalName);
      this.processedDocuments.push(...chunks);
      return chunks;
    } catch (error) {
      console.error("❌ Error loading single document:", error);
      throw error;
    }
  }

  async ensureDirectoryExists(dirPath) {
    try {
      await fs.access(dirPath);
    } catch {
      await fs.mkdir(dirPath, { recursive: true });
      console.log(`📁 Created directory: ${dirPath}`);
    }
  }

  getDocuments() {
    return this.processedDocuments;
  }

  getDocumentCount() {
    return this.processedDocuments.length;
  }

  clearDocuments() {
    this.processedDocuments = [];
  }
}

// ✅ Default export
export default new DocumentLoader();
