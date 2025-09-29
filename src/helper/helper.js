// helpers.js
import fs from "fs";
import path from "path";

class Helpers {
  async ensureDirectoryExists(dirPath) {
    try {
      await fs.promises.access(dirPath);
      return true;
    } catch {
      try {
        await fs.promises.mkdir(dirPath, { recursive: true });
        console.log(`📁 Created directory: ${dirPath}`);
        return true;
      } catch (error) {
        console.error(`❌ Failed to create directory ${dirPath}:`, error);
        return false;
      }
    }
  }

  validateFileType(filename, allowedTypes) {
    const ext = path.extname(filename).toLowerCase();
    return allowedTypes.includes(ext);
  }

  sanitizeFilename(filename) {
    return filename.replace(/[^a-zA-Z0-9.\-_]/g, "_");
  }

  formatBytes(bytes, decimals = 2) {
    if (bytes === 0) return "0 Bytes";

    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ["Bytes", "KB", "MB", "GB"];

    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
  }

  delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substring(2);
  }
}

// ✅ Default export in ESM
export default new Helpers();
