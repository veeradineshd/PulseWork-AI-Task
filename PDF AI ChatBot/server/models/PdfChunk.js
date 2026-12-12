const mongoose = require('mongoose');

const pdfChunkSchema = new mongoose.Schema(
  {
    pdfId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PdfDocument',
      required: true,
      index: true,
    },
    filename: { type: String, required: true },
    chunkIndex: { type: Number, required: true },
    pageNumber: { type: Number, default: 1 },
    text: { type: String, required: true },
    embedding: {
      type: [Number],
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('PdfChunk', pdfChunkSchema);
