const mongoose = require('mongoose');

const pdfDocumentSchema = new mongoose.Schema(
  {
    filename: { type: String, required: true },
    originalName: { type: String, required: true },
    sizeBytes: { type: Number, required: true },
    pageCount: { type: Number, default: 0 },
    chunkCount: { type: Number, default: 0 },
    embeddingDimensions: { type: Number, default: 768 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('PdfDocument', pdfDocumentSchema);
