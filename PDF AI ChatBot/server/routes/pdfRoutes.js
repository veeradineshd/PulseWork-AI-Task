const express = require('express');
const multer = require('multer');
const PdfDocument = require('../models/PdfDocument');
const PdfChunk = require('../models/PdfChunk');
const { extractPdfPages, chunkPages } = require('../services/pdfService');
const { generateEmbeddingsBatch } = require('../services/aiService');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 }, // 25 MB max
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf' || file.originalname.toLowerCase().endsWith('.pdf')) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed.'));
    }
  },
});

// GET /api/pdfs - List all uploaded PDFs
router.get('/', async (req, res) => {
  try {
    const pdfs = await PdfDocument.find().sort({ createdAt: -1 }).lean();
    res.json({ pdfs });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/pdfs/upload - Upload, extract, chunk, embed, and store in Atlas
router.post('/upload', upload.single('pdf'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No PDF file uploaded.' });
    }

    const { originalname, size, buffer } = req.file;

    // 1. Extract text page-by-page
    const { pageCount, pages } = await extractPdfPages(buffer);
    if (!pages.length) {
      return res.status(400).json({ error: 'Could not extract any readable text from this PDF.' });
    }

    // 2. Split into overlapping chunks
    const chunks = chunkPages(pages, { chunkSize: 1000, chunkOverlap: 200 });
    if (!chunks.length) {
      return res.status(400).json({ error: 'PDF produced zero text chunks.' });
    }

    // 3. Generate embeddings for all chunks
    const texts = chunks.map((c) => c.text);
    const embeddings = await generateEmbeddingsBatch(texts, 10);
    const embeddingDimensions = embeddings[0]?.length || 768;

    // 4. Save PdfDocument metadata
    const pdfDoc = await PdfDocument.create({
      filename: originalname,
      originalName: originalname,
      sizeBytes: size,
      pageCount,
      chunkCount: chunks.length,
      embeddingDimensions,
    });

    // 5. Save PdfChunk documents with embeddings to MongoDB Atlas
    const chunkDocs = chunks.map((c, idx) => ({
      pdfId: pdfDoc._id,
      filename: originalname,
      chunkIndex: c.chunkIndex,
      pageNumber: c.pageNumber,
      text: c.text,
      embedding: embeddings[idx],
    }));

    await PdfChunk.insertMany(chunkDocs);

    res.status(201).json({
      message: 'PDF processed and indexed successfully.',
      pdf: pdfDoc,
      stats: {
        pageCount,
        chunkCount: chunks.length,
        embeddingDimensions,
      },
    });
  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).json({ error: err.message || 'Failed to process PDF.' });
  }
});

// DELETE /api/pdfs/:id - Delete a PDF and its chunks
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await PdfDocument.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ error: 'PDF not found.' });
    }
    await PdfChunk.deleteMany({ pdfId: id });
    res.json({ message: 'PDF and its chunks deleted.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
