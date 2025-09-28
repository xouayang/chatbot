// server.js
import express from "express";
import { indexFiles, searchAnswer } from "./src/helper/fileload.js";

const app = express();
app.use(express.json());

// Load file embeddings at startup
await indexFiles();

app.post("/ask", async (req, res) => {
  console.log("cwd:", process.cwd());
  const { question } = req.body;
  const answer = await searchAnswer(question);
  res.json({ reply: answer });
});
app.get("/", (req, res) => {
  res.send("HI SERVER");
});

app.listen(4000, () =>
  console.log("🚀 Server running on http://localhost:4000")
);
