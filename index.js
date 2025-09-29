// // src/index.js
// import express from "express";
// import { initAI, getEmbedding } from "./src/ai.js";
// import { loadDocuments } from "./src/loader.js";
// import { cosineSimilarity } from "./src/utils.js";
// import dotenv from "dotenv";
// dotenv.config();
// const app = express();
// app.use(express.json());

// let docs = [];
// let embeddings = [];

// async function initialize() {
//   await initAI();
//   docs = await loadDocuments();

//   // Precompute embeddings for each document
//   embeddings = await Promise.all(
//     docs.map((d) => getEmbedding(d.content.slice(0, 1000))) // limit chunk size
//   );

//   console.log("📚 Documents indexed and ready!");
// }

// app.post("/ask", async (req, res) => {
//   const { question } = req.body;
//   if (!question) return res.status(400).json({ error: "No question provided" });

//   const qEmbed = await getEmbedding(question);

//   // Find best match
//   let bestScore = -1;
//   let bestDoc = null;
//   docs.forEach((doc, i) => {
//     const score = cosineSimilarity(qEmbed, embeddings[i]);
//     if (score > bestScore) {
//       bestScore = score;
//       bestDoc = doc;
//     }
//   });

//   res.json({
//     answer: bestDoc ? bestDoc.content.slice(0, 500) : "No answer found.",
//     score: bestScore.toFixed(4),
//     source: bestDoc ? bestDoc.name : null,
//   });
// });

// initialize().then(() => {
//   const PORT = process.env.SERVER_PORT || 4000;
//   app.listen(PORT, () =>
//     console.log(`🚀 Server running on http://localhost:${PORT}`)
//   );
// });

// const express = require('express');
import express from "express"
// const multer = require('multer');
import multer from "multer"
// const path = require('path');
import path from "path"
// const aiService = require('../services/aiService');
import aiService from "./src/sevices/aiService.js"
// const documentService = require('../services/documentService');
import documentService from "./src/sevices/documentService.js"
// const documentLoader = require('../loaders/documentLoader');
import documentLoader from "./src/loader/documentLoader.js"
// const helpers = require('../utils/helpers');
import helpers from "./src/utils/helper.js"
// const CONSTANTS = require('../config/constants');
import {PATHS} from "./src/config/constanst.js"

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, PATHS.UPLOADS);
    },
    filename: (req, file, cb) => {
        const safeName = helpers.sanitizeFilename(file.originalname);
        cb(null, Date.now() + '-' + safeName);
    }
});

const upload = multer({
    storage: storage,
    limits: {
        fileSize: MAX_FILE_SIZE
    },
    fileFilter: (req, file, cb) => {
        const isValid = helpers.validateFileType(file.originalname, SUPPORTED_FORMATS);
        if (isValid) {
            cb(null, true);
        } else {
            cb(new Error(`Unsupported file type. Supported types: ${SUPPORTED_FORMATS.join(', ')}`));
        }
    }
});

// Routes
router.post('/ask', async (req, res) => {
    try {
        const { question } = req.body;
        
        if (!question || question.trim().length === 0) {
            return res.status(400).json({
                error: 'Question is required',
                status: 'error'
            });
        }

        const documents = documentService.getChunks();
        
        if (documents.length === 0) {
            return res.status(404).json({
                error: 'No documents loaded. Please upload documents first.',
                status: 'no_documents'
            });
        }

        const result = await aiService.answerQuestion(question, documents);
        
        if (result) {
            res.json({
                question: question,
                answer: result.answer,
                confidence: result.confidence,
                source: result.source,
                method: result.method,
                status: 'found',
                documentCount: documents.length
            });
        } else {
            res.status(404).json({
                question: question,
                answer: "I couldn't find relevant information in the documents to answer your question. Please try rephrasing or ask about something else.",
                status: 'not_found',
                documentCount: documents.length
            });
        }
    } catch (error) {
        console.error('Error in /ask endpoint:', error);
        res.status(500).json({
            error: 'Internal server error',
            message: error.message,
            status: 'error'
        });
    }
});

router.post('/upload', upload.single('document'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                error: 'No file uploaded',
                status: 'error'
            });
        }

        const chunks = await documentLoader.loadSingleDocument(req.file.path, req.file.originalname);
        
        res.json({
            message: 'File uploaded and processed successfully',
            filename: req.file.originalname,
            chunksAdded: chunks.length,
            totalChunks: documentService.getChunkCount(),
            status: 'success'
        });
    } catch (error) {
        console.error('Error in /upload endpoint:', error);
        res.status(500).json({
            error: 'Error processing file',
            message: error.message,
            status: 'error'
        });
    }
});

router.get('/documents', (req, res) => {
    try {
        const chunks = documentService.getChunks();
        const documentSummary = chunks.reduce((acc, chunk) => {
            if (!acc[chunk.source]) {
                acc[chunk.source] = {
                    type: chunk.type,
                    chunks: 0,
                    totalLength: 0
                };
            }
            acc[chunk.source].chunks++;
            acc[chunk.source].totalLength += chunk.length;
            return acc;
        }, {});

        res.json({
            totalChunks: chunks.length,
            totalDocuments: Object.keys(documentSummary).length,
            documents: documentSummary,
            status: 'success'
        });
    } catch (error) {
        console.error('Error in /documents endpoint:', error);
        res.status(500).json({
            error: 'Internal server error',
            status: 'error'
        });
    }
});

router.delete('/documents', (req, res) => {
    try {
        documentService.clearChunks();
        res.json({
            message: 'All documents cleared successfully',
            status: 'success'
        });
    } catch (error) {
        console.error('Error in /documents DELETE endpoint:', error);
        res.status(500).json({
            error: 'Internal server error',
            status: 'error'
        });
    }
});

router.get('/health', (req, res) => {
    res.json({
        status: 'healthy',
        aiReady: aiService.isReady(),
        documentCount: documentService.getChunkCount(),
        timestamp: new Date().toISOString()
    });
});

module.exports = router;
  
