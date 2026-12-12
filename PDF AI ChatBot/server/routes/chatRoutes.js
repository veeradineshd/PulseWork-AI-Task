const express = require('express');
const mongoose = require('mongoose');
const { generateEmbedding, generateAnswer } = require('../services/aiService');
const { searchRelevantChunks } = require('../services/vectorService');

const router = express.Router();

// POST /api/chat - Ask a question about uploaded PDF(s)
router.post('/', async (req, res) => {
  try {
    const { question, pdfId = null, topK = 5 } = req.body;

    if (!question || typeof question !== 'string' || !question.trim()) {
      return res.status(400).json({ error: 'Please provide a valid question.' });
    }
    if (pdfId !== null && pdfId !== undefined && (
      typeof pdfId !== 'string' || !mongoose.Types.ObjectId.isValid(pdfId)
    )) {
      return res.status(400).json({ error: 'Please select a valid PDF.' });
    }

    // 1. Embed the user's question
    const queryVector = await generateEmbedding(question.trim());

    // 2. Retrieve relevant chunks from MongoDB Atlas
    const { chunks, searchMode } = await searchRelevantChunks(queryVector, {
      pdfId: pdfId || null,
      limit: Math.min(Math.max(Number(topK) || 5, 1), 15),
    });

    if (!chunks.length) {
      return res.json({
        answer:
          'No relevant content was found. Please upload a PDF first or try rephrasing your question.',
        sources: [],
        searchMode,
      });
    }

    // 3. Generate AI answer grounded in retrieved chunks
    const answer = await generateAnswer(question.trim(), chunks);

    // 4. Return answer with structured source information
    const sources = chunks.map((c, idx) => ({
      sourceNumber: idx + 1,
      pdfId: c.pdfId,
      filename: c.filename,
      pageNumber: c.pageNumber,
      chunkIndex: c.chunkIndex,
      score: typeof c.score === 'number' ? Number(c.score.toFixed(4)) : null,
      excerpt: c.text,
    }));

    res.json({
      answer,
      sources,
      searchMode,
    });
  } catch (err) {
    console.error('Chat error:', err);
    res.status(500).json({ error: err.message || 'Failed to generate answer.' });
  }
});

module.exports = router;
