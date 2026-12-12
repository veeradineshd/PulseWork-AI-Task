import { useEffect, useRef, useState } from 'react';
import {
  FileText,
  Upload,
  Send,
  Trash2,
  ChevronDown,
  ChevronUp,
  Loader2,
  BookOpen,
  Layers,
} from 'lucide-react';

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
}

function SourcesPanel({ sources, searchMode }) {
  const [open, setOpen] = useState(true);
  if (!sources || sources.length === 0) return null;

  return (
    <div className="sources-section">
      <button className="sources-toggle" onClick={() => setOpen((o) => !o)} type="button">
        <BookOpen size={14} />
        <span>
          Sources ({sources.length}) ·{' '}
          {searchMode === 'atlas_vector_search' ? 'Atlas $vectorSearch' : 'Cosine Similarity'}
        </span>
        {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </button>

      {open && (
        <div className="sources-list">
          {sources.map((src) => (
            <div className="source-card" key={`${src.pdfId}-${src.chunkIndex}`}>
              <div className="source-header">
                <span>
                  [Source {src.sourceNumber}] {src.filename}
                </span>
                <span className="source-meta">
                  Page {src.pageNumber} · Chunk #{src.chunkIndex}
                  {src.score !== null && ` · Score: ${src.score}`}
                </span>
              </div>
              <div className="source-excerpt">{src.excerpt}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [pdfs, setPdfs] = useState([]);
  const [selectedPdfId, setSelectedPdfId] = useState(null);
  const [health, setHealth] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState('');
  const [messages, setMessages] = useState([]);

  const fileInputRef = useRef(null);
  const chatEndRef = useRef(null);

  async function fetchHealth() {
    try {
      const res = await fetch('/api/health');
      const data = await res.json();
      setHealth(data);
    } catch {
      setHealth({ dbConnected: false, provider: 'offline' });
    }
  }

  async function fetchPdfs() {
    try {
      const res = await fetch('/api/pdfs');
      const data = await res.json();
      if (res.ok) {
        setPdfs(data.pdfs || []);
      }
    } catch (err) {
      console.error('Failed to fetch PDFs:', err);
    }
  }

  useEffect(() => {
    fetchHealth();
    fetchPdfs();
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, asking]);

  async function handleFileUpload(file) {
    if (!file) return;
    setError('');
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('pdf', file);

      const res = await fetch('/api/pdfs/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Upload failed');
      }

      await fetchPdfs();
      setSelectedPdfId(data.pdf._id);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: `Indexed "${data.pdf.filename}" (${data.stats.pageCount} pages, ${data.stats.chunkCount} chunks, ${data.stats.embeddingDimensions}-dim embeddings). Ask me anything about it!`,
          sources: [],
        },
      ]);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  async function handleDeletePdf(e, id) {
    e.stopPropagation();
    setError('');
    try {
      const res = await fetch(`/api/pdfs/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Delete failed');
      }
      if (selectedPdfId === id) setSelectedPdfId(null);
      await fetchPdfs();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleAsk(e) {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || asking) return;

    setError('');
    setQuestion('');
    setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setAsking(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: trimmed,
          pdfId: selectedPdfId,
          topK: 5,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to get answer');
      }

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: data.answer,
          sources: data.sources || [],
          searchMode: data.searchMode,
        },
      ]);
    } catch (err) {
      setError(err.message);
    } finally {
      setAsking(false);
    }
  }

  const activePdf = pdfs.find((p) => p._id === selectedPdfId);

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <FileText size={18} />
          </div>
          <span>AI PDF Chatbot</span>
        </div>

        <div
          className={`upload-box ${dragOver ? 'drag-over' : ''}`}
          onClick={() => !uploading && fileInputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const file = e.dataTransfer.files?.[0];
            if (file) handleFileUpload(file);
          }}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,.pdf"
            hidden
            onChange={(e) => handleFileUpload(e.target.files?.[0])}
          />
          {uploading ? (
            <>
              <Loader2 size={24} className="spin" style={{ margin: '0 auto', color: '#6366f1' }} />
              <p>
                <strong>Processing PDF...</strong>
                <br />
                Extracting, chunking &amp; embedding
              </p>
            </>
          ) : (
            <>
              <Upload size={24} style={{ margin: '0 auto', color: '#6366f1' }} />
              <p>
                <strong>Click or drop a PDF</strong>
                <br />
                Up to 25 MB
              </p>
            </>
          )}
        </div>

        <div className="pdf-list-header">
          <span>Knowledge Base ({pdfs.length})</span>
          {selectedPdfId && (
            <button
              type="button"
              className="icon-btn"
              style={{ fontSize: '0.72rem', width: 'auto', padding: '2px 6px' }}
              onClick={() => setSelectedPdfId(null)}
            >
              All PDFs
            </button>
          )}
        </div>

        <div className="pdf-list">
          <div
            className={`pdf-item ${selectedPdfId === null ? 'active' : ''}`}
            onClick={() => setSelectedPdfId(null)}
          >
            <div className="pdf-info">
              <div className="pdf-name">
                <Layers size={13} style={{ display: 'inline', marginRight: 6 }} />
                All Uploaded PDFs
              </div>
              <div className="pdf-meta">Search across entire library</div>
            </div>
          </div>

          {pdfs.map((pdf) => (
            <div
              key={pdf._id}
              className={`pdf-item ${selectedPdfId === pdf._id ? 'active' : ''}`}
              onClick={() => setSelectedPdfId(pdf._id)}
            >
              <div className="pdf-info">
                <div className="pdf-name" title={pdf.filename}>
                  {pdf.filename}
                </div>
                <div className="pdf-meta">
                  {pdf.pageCount}p · {pdf.chunkCount} chunks · {formatBytes(pdf.sizeBytes)}
                </div>
              </div>
              <button
                type="button"
                className="icon-btn"
                title="Delete PDF"
                onClick={(e) => handleDeletePdf(e, pdf._id)}
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="scope-pill">
            Querying:{' '}
            <strong>{activePdf ? activePdf.filename : 'All Uploaded PDFs'}</strong>
          </div>
          <div className="status-badges">
            <span className="badge">
              <span className={`dot ${health?.dbConnected ? 'green' : 'red'}`} />
              {health?.dbConnected ? 'Atlas Connected' : 'DB Disconnected'}
            </span>
            {health?.provider && (
              <span className="badge">
                AI: {health.provider === 'ollama' ? 'Ollama (local)' : health.provider}
              </span>
            )}
          </div>
        </header>

        <div className="chat-scroll">
          {error && <div className="error-banner">{error}</div>}

          {messages.length === 0 ? (
            <div className="empty-state">
              <h2>Chat with your PDFs</h2>
              <p>
                Upload a PDF to extract and index its text in MongoDB Atlas. Ollama runs embeddings
                and answer generation locally, with no OpenAI API key or paid plan required. Ask
                questions below for grounded answers with page citations.
              </p>
            </div>
          ) : (
            messages.map((msg, idx) => (
              <div key={idx} className={`message ${msg.role}`}>
                <div className="bubble">{msg.text}</div>
                {msg.role === 'assistant' && (
                  <SourcesPanel sources={msg.sources} searchMode={msg.searchMode} />
                )}
              </div>
            ))
          )}

          {asking && (
            <div className="message assistant">
              <div className="bubble" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Loader2 size={16} className="spin" />
                Searching relevant chunks and generating answer...
              </div>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        <footer className="input-bar">
          <form className="input-form" onSubmit={handleAsk}>
            <input
              type="text"
              placeholder={
                pdfs.length === 0
                  ? 'Upload a PDF first, then ask a question...'
                  : 'Ask a question about your PDF...'
              }
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              disabled={asking}
            />
            <button type="submit" className="send-btn" disabled={asking || !question.trim()}>
              <Send size={16} />
              Ask
            </button>
          </form>
        </footer>
      </main>
    </div>
  );
}
