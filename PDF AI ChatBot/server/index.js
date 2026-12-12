require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const pdfRoutes = require('./routes/pdfRoutes');
const chatRoutes = require('./routes/chatRoutes');
const { getProvider } = require('./services/aiService');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    dbConnected: mongoose.connection.readyState === 1,
    provider: getProvider(),
    vectorIndexName: process.env.ATLAS_VECTOR_INDEX_NAME || 'vector_index',
  });
});

app.use('/api/pdfs', pdfRoutes);
app.use('/api/chat', chatRoutes);

// Global error handler (including multer errors)
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

async function start() {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    console.warn('WARNING: MONGODB_URI is not set in server/.env. Starting server without DB connection.');
  } else {
    try {
      await mongoose.connect(mongoUri);
      console.log('Connected to MongoDB Atlas');
    } catch (err) {
      console.error('MongoDB connection error:', err.message);
    }
  }

  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

start();
