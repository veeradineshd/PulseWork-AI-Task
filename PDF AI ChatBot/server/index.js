require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const pdfRoutes = require('./routes/pdfRoutes');
const chatRoutes = require('./routes/chatRoutes');
const { getProvider, isProviderConfigured } = require('./services/aiService');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.use('/api', (req, res, next) => {
  if (req.path === '/health') return next();

  const internalToken = process.env.PDF_AI_INTERNAL_TOKEN;
  if (!internalToken) {
    if (process.env.NODE_ENV === 'production') {
      return res.status(503).json({ error: 'PDF_AI_INTERNAL_TOKEN is not configured.' });
    }
    return next();
  }
  if (req.get('x-pdf-ai-token') !== internalToken) {
    return res.status(401).json({ error: 'Authentication is required.' });
  }
  next();
});

// Health check
app.get('/api/health', (req, res) => {
  const dbConnected = mongoose.connection.readyState === 1;
  res.json({
    status: dbConnected ? 'ok' : 'degraded',
    dbConnected,
    provider: getProvider(),
    providerConfigured: isProviderConfigured(),
    vectorIndexName: process.env.ATLAS_VECTOR_INDEX_NAME || 'vector_index',
  });
});

app.use('/api/pdfs', pdfRoutes);
app.use('/api/chat', chatRoutes);

// Global error handler (including multer errors)
app.use((err, req, res, _next) => {
  console.error('Server error:', err);
  const status = err.code === 'LIMIT_FILE_SIZE'
    ? 413
    : err.message === 'Only PDF files are allowed.'
      ? 400
      : err.status || 500;
  res.status(status).json({ error: err.message || 'Internal server error' });
});

async function start() {
  if (process.env.NODE_ENV === 'production' && !process.env.PDF_AI_INTERNAL_TOKEN) {
    throw new Error('PDF_AI_INTERNAL_TOKEN must be configured in production.');
  }

  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error('MONGODB_URI is not configured in the PDF assistant server environment.');
  } else {
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB Atlas');
  }

  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Unable to start PDF assistant server:', err);
  process.exitCode = 1;
});
