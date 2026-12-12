const mongoose = require('mongoose');
const PdfChunk = require('../models/PdfChunk');

function cosineSimilarity(a, b) {
  if (!a || !b || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

/**
 * Retrieve top-K relevant chunks using MongoDB Atlas $vectorSearch.
 * Falls back to in-memory cosine similarity if the Atlas Vector Search index
 * is not yet configured or if running on a non-Atlas MongoDB instance.
 */
async function searchRelevantChunks(queryVector, { pdfId = null, limit = 5 } = {}) {
  const indexName = process.env.ATLAS_VECTOR_INDEX_NAME || 'vector_index';

  const vectorSearchStage = {
    $vectorSearch: {
      index: indexName,
      path: 'embedding',
      queryVector,
      numCandidates: Math.max(limit * 10, 50),
      limit,
    },
  };

  if (pdfId && mongoose.Types.ObjectId.isValid(pdfId)) {
    vectorSearchStage.$vectorSearch.filter = {
      pdfId: new mongoose.Types.ObjectId(pdfId),
    };
  }

  const pipeline = [
    vectorSearchStage,
    {
      $project: {
        _id: 1,
        pdfId: 1,
        filename: 1,
        chunkIndex: 1,
        pageNumber: 1,
        text: 1,
        score: { $meta: 'vectorSearchScore' },
      },
    },
  ];

  try {
    const results = await PdfChunk.aggregate(pipeline);
    // If Atlas $vectorSearch returns results, return them
    if (results.length > 0) {
      return { chunks: results, searchMode: 'atlas_vector_search' };
    }
    // If 0 results, double-check whether chunks actually exist (e.g. unindexed yet)
    const query = pdfId && mongoose.Types.ObjectId.isValid(pdfId) ? { pdfId } : {};
    const existingCount = await PdfChunk.countDocuments(query);
    if (existingCount === 0) {
      return { chunks: [], searchMode: 'atlas_vector_search' };
    }
    // Chunks exist but $vectorSearch returned 0 (index still building or filter not indexed)
  } catch (err) {
    // Expected if $vectorSearch index isn't created yet or local MongoDB is used
    console.warn('Atlas $vectorSearch unavailable, using cosine fallback:', err.message);
  }

  // Cosine similarity fallback
  const filter = pdfId && mongoose.Types.ObjectId.isValid(pdfId) ? { pdfId } : {};
  const allChunks = await PdfChunk.find(filter).lean();

  const scored = allChunks
    .map((chunk) => ({
      _id: chunk._id,
      pdfId: chunk.pdfId,
      filename: chunk.filename,
      chunkIndex: chunk.chunkIndex,
      pageNumber: chunk.pageNumber,
      text: chunk.text,
      score: cosineSimilarity(queryVector, chunk.embedding),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  return { chunks: scored, searchMode: 'cosine_fallback' };
}

module.exports = { searchRelevantChunks, cosineSimilarity };
