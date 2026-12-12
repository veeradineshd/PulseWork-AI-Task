const { GoogleGenAI } = require('@google/genai');
const OpenAI = require('openai');

function getProvider() {
  const explicit = (process.env.LLM_PROVIDER || '').toLowerCase().trim();
  if (!explicit) return 'ollama';
  if (explicit === 'ollama' || explicit === 'gemini' || explicit === 'openai') {
    return explicit;
  }
  throw new Error('LLM_PROVIDER must be one of: ollama, gemini, or openai.');
}

function isProviderConfigured() {
  const provider = getProvider();
  if (provider === 'ollama') return true;
  const apiKey = provider === 'gemini' ? process.env.GEMINI_API_KEY : process.env.OPENAI_API_KEY;
  const configuredKey = apiKey?.trim();
  return Boolean(configuredKey && configuredKey !== 'your_gemini_api_key_here');
}

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    throw new Error('GEMINI_API_KEY is not configured in server/.env');
  }
  return new GoogleGenAI({ apiKey });
}

function getOpenAIClient() {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY is not configured in server/.env');
  }
  return new OpenAI({ apiKey });
}

function getOllamaUrl() {
  return (process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434').replace(/\/+$/, '');
}

async function ollamaRequest(endpoint, payload) {
  let response;
  try {
    response = await fetch(`${getOllamaUrl()}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    throw new Error(
      `Could not connect to Ollama at ${getOllamaUrl()}. Start Ollama and pull the configured models. (${err.message})`
    );
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Ollama request failed with status ${response.status}.`);
  }
  return data;
}

function getOllamaEmbeddingModel() {
  return process.env.OLLAMA_EMBEDDING_MODEL || 'nomic-embed-text';
}

function getOllamaChatModel() {
  return process.env.OLLAMA_CHAT_MODEL || 'llama3.2';
}

/**
 * Generate an embedding vector for a single text string.
 */
async function generateEmbedding(text) {
  const provider = getProvider();

  if (provider === 'ollama') {
    const data = await ollamaRequest('/api/embed', {
      model: getOllamaEmbeddingModel(),
      input: text,
    });
    const embedding = data.embeddings?.[0];
    if (!Array.isArray(embedding) || embedding.length === 0) {
      throw new Error('Ollama returned no embedding. Check the configured embedding model.');
    }
    return embedding;
  }

  if (provider === 'openai') {
    const client = getOpenAIClient();
    const model = process.env.OPENAI_EMBEDDING_MODEL || 'text-embedding-3-small';
    const res = await client.embeddings.create({
      model,
      input: text,
    });
    return res.data[0].embedding;
  }

  // Default: Gemini
  const ai = getGeminiClient();
  const model = process.env.GEMINI_EMBEDDING_MODEL || 'text-embedding-004';
  const res = await ai.models.embedContent({
    model,
    contents: text,
  });
  return res.embeddings[0].values;
}

/**
 * Generate embeddings for an array of strings in batches.
 */
async function generateEmbeddingsBatch(texts, batchSize = 10) {
  if (getProvider() === 'ollama') {
    const embeddings = [];
    for (let i = 0; i < texts.length; i += batchSize) {
      const batch = texts.slice(i, i + batchSize);
      const data = await ollamaRequest('/api/embed', {
        model: getOllamaEmbeddingModel(),
        input: batch,
      });
      if (!Array.isArray(data.embeddings) || data.embeddings.length !== batch.length) {
        throw new Error('Ollama returned an unexpected number of embeddings.');
      }
      embeddings.push(...data.embeddings);
    }
    return embeddings;
  }

  const embeddings = [];
  for (let i = 0; i < texts.length; i += batchSize) {
    const batch = texts.slice(i, i + batchSize);
    const results = await Promise.all(batch.map((t) => generateEmbedding(t)));
    embeddings.push(...results);
  }
  return embeddings;
}

/**
 * Generate an AI answer grounded in retrieved PDF chunks.
 */
async function generateAnswer(question, retrievedChunks) {
  const provider = getProvider();

  const contextBlock = retrievedChunks
    .map(
      (c, idx) =>
        `[Source ${idx + 1} | File: ${c.filename} | Page: ${c.pageNumber} | Chunk #${c.chunkIndex}]\n${c.text}`
    )
    .join('\n\n---\n\n');

  const systemInstruction = `You are a helpful AI PDF assistant. Answer accurately using only the provided PDF excerpts.
Every factual sentence must end with an inline citation such as [Source 1], matching the source numbers provided.
For summary or description requests, summarize the relevant facts present in the excerpts. The PDF does not need a section explicitly called "summary".
When an excerpt contains relevant facts, use them instead of saying that no relevant information was found. Say a specific detail could not be found only when that detail is absent. Do not guess missing details.`;

  const userPrompt = `Context from uploaded PDF(s):
${contextBlock}

Question: ${question}

Answer concisely using only the context above. For a summary, describe the facts that are present rather than looking for a separate summary section. Cite each factual sentence with inline [Source N]. If a specific requested detail is absent, say that detail is not stated instead of guessing.`;

  if (provider === 'ollama') {
    const data = await ollamaRequest('/api/chat', {
      model: getOllamaChatModel(),
      stream: false,
      messages: [
        { role: 'system', content: systemInstruction },
        { role: 'user', content: userPrompt },
      ],
      options: {
        temperature: 0.1,
        num_ctx: Number(process.env.OLLAMA_CONTEXT_LENGTH) || 8192,
      },
    });
    const answer = data.message?.content?.trim();
    if (!answer) {
      throw new Error('Ollama returned an empty answer. Check the configured chat model.');
    }
    return answer;
  }

  if (provider === 'openai') {
    const client = getOpenAIClient();
    const model = process.env.OPENAI_CHAT_MODEL || 'gpt-4o-mini';
    const res = await client.chat.completions.create({
      model,
      messages: [
        { role: 'system', content: systemInstruction },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.2,
    });
    return res.choices[0].message.content;
  }

  // Default: Gemini
  const ai = getGeminiClient();
  const model = process.env.GEMINI_CHAT_MODEL || 'gemini-2.5-flash';
  const res = await ai.models.generateContent({
    model,
    contents: userPrompt,
    config: {
      systemInstruction,
      temperature: 0.2,
    },
  });
  return res.text;
}

module.exports = {
  getProvider,
  isProviderConfigured,
  generateEmbedding,
  generateEmbeddingsBatch,
  generateAnswer,
};
