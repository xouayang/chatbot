import express from "express";
import http from "http";
import { Server } from "socket.io";
import { pipeline } from "@xenova/transformers";
import db_connect from "./src/config/db.js";
import aqSchema from "./src/model/qaSchema.model.js"
// --- Setup ---
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "http://localhost:3000", methods: ["GET", "POST"] }
});

const embedder = await pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2");

// cosine similarity
function cosineSim(a, b) {
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] ** 2;
    normB += b[i] ** 2;
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

// --- Socket.io ---
io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  socket.on("customerMessage", async (msg) => {
    // broadcast customer msg
    io.to(socket.id).emit("chatMessage", { sender: "customer", text: msg });

    // embed user message
    const embedding = (await embedder(msg, { pooling: "mean", normalize: true }))[0];
    const allQA = await aqSchema.findAll();

    // find best match
    let bestMatch = null, bestScore = 0;
    for (let qa of allQA) {
      const score = cosineSim(embedding, qa.embedding);
      if (score > bestScore) {
        bestScore = score;
        bestMatch = qa;
      }
    }

    let reply = "Sorry, I don’t know that yet. Can you teach me?";
    if (bestMatch && bestScore > 0.7) {
      reply = bestMatch.answer;
    }

    // send bot reply
    io.to(socket.id).emit("chatMessage", { sender: "bot", text: reply });
  });

  socket.on("teachBot", async ({ question, answer }) => {
    const embedding = (await embedder(question, { pooling: "mean", normalize: true }))[0];
    await aqSchema.create({ question, answer, embedding });
    io.to(socket.id).emit("chatMessage", { sender: "bot", text: "Thanks! I’ve learned that." });
  });

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
  });
});

server.listen(4000, () => console.log("Chatbot running at http://localhost:4000"));
