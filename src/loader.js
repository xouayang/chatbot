// src/loader.js
import fs from "fs";
import path from "path";
import textract from "textract";

const DATA_DIR = path.join(process.cwd(), "data");

function extractText(filePath) {
  return new Promise((resolve, reject) => {
    textract.fromFileWithPath(filePath, (error, text) => {
      if (error) reject(error);
      else resolve(text);
    });
  });
}

export async function loadDocuments() {
  const files = fs.readdirSync(DATA_DIR);
  const docs = [];

  for (let file of files) {
    const filePath = path.join(DATA_DIR, file);
    try {
      const text = await extractText(filePath);
      docs.push({ name: file, content: text });
    } catch (err) {
      console.error(`❌ Failed to read ${file}:`, err.message);
    }
  }

  console.log(`✅ Loaded ${docs.length} documents`);
  return docs;
}
