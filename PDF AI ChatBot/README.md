# AI PDF Chatbot (MERN + MongoDB Atlas Vector Search)

Full-stack RAG (Retrieval-Augmented Generation) chatbot built with **MongoDB Atlas, Express, React, and Node.js**. Ask questions about uploaded PDF attachments and get answers grounded in retrieved passages with filename and page citations.

## Features
- **Upload PDF**: Drag-and-drop or select PDFs up to 25 MB.
- **Extract Text**: Page-by-page text extraction using `pdf-parse` while preserving page numbers.
- **Chunking**: Overlapping text chunking (`1000` chars with `200` char overlap) for high retrieval accuracy.
- **Local AI by default**: Uses Ollama for embeddings and answer generation; no OpenAI subscription or API key is needed.
- **Optional hosted AI**: Also supports Google Gemini and OpenAI when configured.
- **Store Vectors in Atlas**: Saves PDF metadata (`pdfdocuments`) and chunk embeddings (`pdfchunks`) in MongoDB Atlas.
- **Retrieve Relevant Chunks**: Uses MongoDB Atlas `$vectorSearch` (with automatic cosine similarity fallback if the Atlas Vector Search index is not yet created).
- **AI Answer with Source Information**: Displays grounded answers with `[Source N]` citations, filename, page number, chunk index, similarity score, and exact chunk excerpt.

## Setup

### 1. Install and start Ollama
Install [Ollama](https://ollama.com/download), then download the default local models:

```bash
ollama pull nomic-embed-text
ollama pull llama3.2
```

Ollama must be running while using the app. Models run locally and do not require a paid OpenAI account. The default models need several GB of disk space and answer speed depends on your computer.

### 2. Configure Backend (`server/.env`)
Copy `server/.env.example` to `server/.env`. Set `MONGODB_URI` to your MongoDB Atlas connection string. The sample config uses Ollama by default; keep `LLM_PROVIDER=ollama` to avoid hosted AI APIs.

### 3. Create MongoDB Atlas Vector Search Index (recommended)
In MongoDB Atlas → **Database** → **Atlas Search** → **Create Search Index** → **Atlas Vector Search (JSON Editor)** on collection `pdfchunks`, index name `vector_index`:

```json
{
  "fields": [
    {
      "type": "vector",
      "path": "embedding",
      "numDimensions": 768,
      "similarity": "cosine"
    },
    {
      "type": "filter",
      "path": "pdfId"
    }
  ]
}
```
The default `nomic-embed-text` model returns 768-dimensional vectors. If you change the embedding model, recreate the index with that model's dimensions and re-upload PDFs. Without this Atlas index, the app attempts a cosine-similarity fallback over stored MongoDB chunks.

### 4. Run the App
In two terminals:

**Backend:**
```bash
cd server
npm run dev
```

**Frontend:**
```bash
cd client
npm run dev
```

Open `http://localhost:5173`.

### Optional hosted AI providers
To use a hosted provider instead, set `LLM_PROVIDER=gemini` or `LLM_PROVIDER=openai` in `server/.env` and configure the corresponding API key. Existing saved vectors must be re-created if the hosted embedding model has different dimensions.
