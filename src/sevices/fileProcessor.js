// fileProcessor.js
import fs from "fs/promises"; // ✅ use promises API directly
import path from "path";
import pdfParse from "pdf-parse";
import mammoth from "mammoth";
import XLSX from "xlsx";
import chunker from "../utils/chunker.js";
import { SUPPORTED_FORMATS } from "../config/constanst.js";

class FileProcessor {
  constructor() {
    this.supportedFormats = SUPPORTED_FORMATS;
  }

  async processDirectory(directoryPath) {
    try {
      const files = await fs.readdir(directoryPath);
      const allChunks = [];

      for (const file of files) {
        const filePath = path.join(directoryPath, file);
        const fileExt = path.extname(file).toLowerCase();

        if (this.supportedFormats.includes(fileExt)) {
          console.log(`📄 Processing: ${file}`);
          const chunks = await this.processFile(filePath, file);
          allChunks.push(...chunks);
        }
      }

      return allChunks;
    } catch (error) {
      console.error("Error processing directory:", error);
      return [];
    }
  }

  async processFile(filePath, originalName) {
    const fileExt = path.extname(originalName).toLowerCase();

    try {
      let content = "";

      switch (fileExt) {
        case ".pdf":
          content = await this.processPDF(filePath);
          break;
        case ".docx":
          content = await this.processDOCX(filePath);
          break;
        case ".txt":
          content = await this.processTXT(filePath);
          break;
        case ".xlsx":
        case ".xls":
          content = await this.processExcel(filePath);
          break;
        case ".json":
          content = await this.processJSON(filePath);
          break;
        case ".csv":
          content = await this.processCSV(filePath);
          break;
        default:
          throw new Error(`Unsupported file format: ${fileExt}`);
      }

      return chunker.chunkContent(content, originalName, fileExt);
    } catch (error) {
      console.error(`Error processing file ${originalName}:`, error);
      return [];
    }
  }

  async processBuffer(fileBuffer, originalName, extension) {
    const fileExt = extension.toLowerCase();

    try {
      let content = "";

      switch (fileExt) {
        case ".pdf":
          content = await this.processPDFBuffer(fileBuffer);
          break;
        case ".docx":
          content = await this.processDOCXBuffer(fileBuffer);
          break;
        case ".txt":
          content = fileBuffer.toString("utf8");
          break;
        default:
          throw new Error(`Buffer processing not supported for: ${fileExt}`);
      }

      return chunker.chunkContent(content, originalName, fileExt);
    } catch (error) {
      console.error(`Error processing buffer ${originalName}:`, error);
      return [];
    }
  }

  async processPDF(filePath) {
    const dataBuffer = await fs.readFile(filePath);
    const data = await pdfParse(dataBuffer);
    return data.text;
  }

  async processPDFBuffer(buffer) {
    const data = await pdfParse(buffer);
    return data.text;
  }

  async processDOCX(filePath) {
    const result = await mammoth.extractRawText({ path: filePath });
    return result.value;
  }

  async processDOCXBuffer(buffer) {
    const result = await mammoth.extractRawText({ buffer: buffer });
    return result.value;
  }

  async processTXT(filePath) {
    return await fs.readFile(filePath, "utf8");
  }

  async processExcel(filePath) {
    const workbook = XLSX.readFile(filePath);
    let text = "";

    workbook.SheetNames.forEach((sheetName) => {
      const worksheet = workbook.Sheets[sheetName];
      const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

      jsonData.forEach((row) => {
        if (Array.isArray(row)) {
          const rowText = row
            .filter(
              (cell) => cell != null && cell.toString().trim().length > 0
            )
            .map((cell) => cell.toString().trim())
            .join(" | ");

          if (rowText.length > 0) {
            text += rowText + "\n";
          }
        }
      });
    });

    return text;
  }

  async processJSON(filePath) {
    const content = await fs.readFile(filePath, "utf8");
    const data = JSON.parse(content);

    // Convert JSON to readable text
    if (typeof data === "object") {
      return this.flattenObject(data);
    }

    return JSON.stringify(data, null, 2);
  }

  async processCSV(filePath) {
    const workbook = XLSX.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    return XLSX.utils.sheet_to_csv(worksheet);
  }

  flattenObject(obj, prefix = "") {
    let result = "";

    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        const value = obj[key];
        const newPrefix = prefix ? `${prefix}.${key}` : key;

        if (typeof value === "object" && value !== null) {
          result += this.flattenObject(value, newPrefix);
        } else {
          result += `${newPrefix}: ${value}\n`;
        }
      }
    }

    return result;
  }

  getSupportedFormats() {
    return this.supportedFormats;
  }
}

// ✅ Default export
export default new FileProcessor();
