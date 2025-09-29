// // src/helper/fileload.js
// import fs from "fs";
// import path from "path";
// import { fileURLToPath } from "url";
// import { pipeline } from "@xenova/transformers";
// import textract from "textract";

// const __filename = fileURLToPath(import.meta.url);
// const __dirname = path.dirname(__filename);

// let documents = [];
// let embedder = null;

// // cosine similarity
// function cosineSim(a, b) {
//   let dot = 0, normA = 0, normB = 0;
//   for (let i = 0; i < a.length; i++) {
//     dot += a[i] * b[i];
//     normA += a[i] ** 2;
//     normB += b[i] ** 2;
//   }
//   return dot / (Math.sqrt(normA) * Math.sqrt(normB));
// }

// // Corrected logic: Use fs.readFile for text, textract for binary formats
// function readFileContent(filePath) {
//   const ext = path.extname(filePath).toLowerCase();
//   return new Promise((resolve, reject) => {
//     if (ext === ".txt" || ext === ".md" || ext === ".json") {
//       fs.readFile(filePath, "utf8", (err, data) => (err ? reject(err) : resolve(data)));
//     } else {
//       textract.fromFileWithPath(filePath, (err, text) => (err ? reject(err) : resolve(text || "")));
//     }
//   });
// }

// // find data directory (several candidates) and make sure it exists
// function resolveDataPath(customPath) {
//   const candidates = [
//     customPath,
//     path.join(process.cwd(), "src", "data"),
//     path.join(process.cwd(), "data"),
//     path.join(__dirname, "..", "data"),
//     path.join(__dirname, "data"),
//   ].filter(Boolean);

//   for (const p of candidates) {
//     if (!p) continue;
//     try {
//       if (fs.existsSync(p) && fs.statSync(p).isDirectory()) return p;
//     } catch (e) {}
//   }

//   const fallback = path.join(process.cwd(), "data");
//   fs.mkdirSync(fallback, { recursive: true });
//   console.log(`Created data folder at ${fallback} — add files and restart.`);
//   return fallback;
// }

// // public: index files and build embeddings
// export async function indexFiles(options = {}) {
//   // Ensure embedder is initialized with the correct model only once
//   embedder = embedder ?? (await pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2"));
//   console.log("Embedder initialized.");

//   const dataPath = resolveDataPath(options.dataPath);
//   console.log("Using data folder:", dataPath);
//   const files = fs.readdirSync(dataPath).filter((f) => !f.startsWith("."));
//   if (!files.length) {
//     console.log("No files found in data folder. Add .txt/.docx/.pdf files and restart.");
//     return;
//   }
//   console.log("Files found:", files);

//   documents = []; // reset

//   for (const file of files) {
//     const filePath = path.join(dataPath, file);
//     try {
//       const raw = await readFileContent(filePath);
//       if (!raw) {
//         console.log(`Empty text extracted from ${file}, skipping.`);
//         continue;
//       }

//       // Clean & chunk
//       const text = raw.replace(/\s+/g, " ").trim();
//       const chunkSize = options.chunkSize || 800;
//       const regex = new RegExp(`.{1,${chunkSize}}`, "gs");
//       const chunks = text.match(regex) || [];

//       for (const chunk of chunks) {
//         const embedding = (await embedder(chunk, { pooling: "mean", normalize: true }))[0];
//         documents.push({ source: file, content: chunk, embedding });
//       }
//     } catch (err) {
//       console.error(`Error reading ${file}:`, err.message);
//     }
//   }

//   console.log(`Indexed ${documents.length} chunks from ${files.length} files`);
// }

// // public: search query
// export async function searchAnswer(query, options = {}) {
//   // Use the existing embedder, assuming it was initialized by indexFiles
//   if (!embedder) {
//       // This should not happen if `indexFiles` was called correctly at startup
//       return { found: false, score: 0, text: "❌ Embedding model not initialized." };
//   }
  
//   const qEmb = (await embedder(query, { pooling: "mean", normalize: true }))[0];

//   let best = null;
//   let bestScore = -1;
//   for (const doc of documents) {
//     const score = cosineSim(qEmb, doc.embedding);
//     if (score > bestScore) {
//       bestScore = score;
//       best = doc;
//     }
//   }

//   const threshold = typeof options.threshold === "number" ? options.threshold : 0.45;

//   if (best) {
//     console.log(`🔎 Query="${query}" Best="${best.content.slice(0,80)}..." score=${bestScore.toFixed(3)}`);
//     if (bestScore >= threshold) {
//       return { found: true, score: bestScore, text: `(From ${best.source}) ${best.content}` };
//     } else {
//       return { found: false, score: bestScore, text: `⚠️ Closest (score ${bestScore.toFixed(3)}): (From ${best.source}) ${best.content}` };
//     }
//   } else {
//     return { found: false, score: 0, text: "❌ No documents indexed." };
//   }
// }

// // optional getter for docs (for debugging)
// export function getIndexedDocs() {
//   return documents;
// }
const express = require('express');
const fs = require('fs');
const path = require('path');
const { pipeline } = require('@xenova/transformers');

const app = express();
const PORT = process.env.SERVER_PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const QA_FILE_PATH = path.join(__dirname, 'data', 'qa.txt');

// Initialize the question-answering model
let questionAnswerer = null;

async function initializeAI() {
    try {
        console.log('Loading AI model... This may take a minute.');
        questionAnswerer = await pipeline(
            'question-answering',
            'Xenova/distilbert-base-cased-distilled-squad'
        );
        console.log('AI model loaded successfully!');
    } catch (error) {
        console.error('Error loading AI model:', error);
    }
}

// Read and preprocess the Q&A file
function readQAFile() {
    try {
        const data = fs.readFileSync(QA_FILE_PATH, 'utf8');
        return data;
    } catch (error) {
        console.error('Error reading Q&A file:', error);
        return '';
    }
}

// AI-powered question answering
async function answerQuestion(userQuestion) {
    if (!questionAnswerer) {
        throw new Error('AI model not loaded yet');
    }

    const context = readQAFile();
    
    try {
        const result = await questionAnswerer(userQuestion, context);
        return {
            answer: result.answer,
            confidence: result.score,
            found: result.score > 0.1 // Threshold for considering it a valid answer
        };
    } catch (error) {
        console.error('AI processing error:', error);
        throw error;
    }
}

// Routes
app.get('/', (req, res) => {
    res.send(`
        <h1>AI Customer Support</h1>
        <form action="/ask" method="POST">
            <input type="text" name="question" placeholder="Ask your question..." style="width: 300px; padding: 10px;" required>
            <button type="submit" style="padding: 10px 20px;">Ask AI</button>
        </form>
        <p><em>Powered by Transformers.js</em></p>
    `);
});

app.post('/ask', async (req, res) => {
    const userQuestion = req.body.question;
    
    if (!userQuestion) {
        return res.status(400).json({ error: 'Question is required' });
    }

    try {
        const result = await answerQuestion(userQuestion);
        
        if (result.found) {
            res.json({
                question: userQuestion,
                answer: result.answer,
                confidence: result.confidence,
                status: 'found'
            });
        } else {
            res.status(404).json({
                question: userQuestion,
                answer: 'I\'m not sure about that. Please contact our support team for more specific questions.',
                confidence: result.confidence,
                status: 'not_found'
            });
        }
    } catch (error) {
        res.status(500).json({
            error: 'AI service temporarily unavailable',
            message: error.message
        });
    }
});

// Initialize AI and start server
initializeAI().then(() => {
    app.listen(PORT, () => {
        console.log(`AI Customer Support running on http://localhost:${PORT}`);
    });
});