import { useEffect, useRef, useState } from 'react'
import {
  Bot,
  ChevronDown,
  FileText,
  LoaderCircle,
  MessageCircle,
  Paperclip,
  Send,
  Trash2,
  X,
} from 'lucide-react'

const apiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:3001/api').replace(/\/+$/, '')

async function requestPdfApi(path, options = {}) {
  const response = await fetch(`${apiUrl}/pdf-ai${path}`, {
    credentials: 'include',
    ...options,
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(
      result.error?.message || result.error || 'The PDF assistant request failed.',
    )
  }
  return result
}

export default function PdfChatWidget() {
  const [isOpen, setIsOpen] = useState(false)
  const [pdfs, setPdfs] = useState([])
  const [selectedPdfId, setSelectedPdfId] = useState('')
  const [provider, setProvider] = useState('')
  const [providerConfigured, setProviderConfigured] = useState(null)
  const [question, setQuestion] = useState('')
  const [messages, setMessages] = useState([])
  const [error, setError] = useState('')
  const [loadingLibrary, setLoadingLibrary] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [asking, setAsking] = useState(false)
  const fileInputRef = useRef(null)
  const chatEndRef = useRef(null)

  useEffect(() => {
    if (!isOpen) return undefined

    let active = true
    Promise.all([
      requestPdfApi('/health'),
      requestPdfApi('/pdfs'),
    ])
      .then(([health, library]) => {
        if (!active) return
        setProvider(health.provider || '')
        setProviderConfigured(health.providerConfigured)
        setPdfs(library.pdfs || [])
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Unable to connect to the PDF assistant.')
      })
      .finally(() => {
        if (active) setLoadingLibrary(false)
      })

    return () => {
      active = false
    }
  }, [isOpen])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, asking])

  async function uploadPdf(file) {
    if (!file) return
    setError('')
    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('pdf', file)
      const result = await requestPdfApi('/pdfs/upload', { method: 'POST', body: formData })
      setPdfs((current) => [result.pdf, ...current.filter((pdf) => pdf._id !== result.pdf._id)])
      setSelectedPdfId(result.pdf._id)
      setMessages((current) => [...current, {
        role: 'assistant',
        text: `Indexed "${result.pdf.filename}" (${result.stats.pageCount} pages). Ask me anything about it.`,
        sources: [],
      }])
    } catch (requestError) {
      setError(requestError.message || 'Unable to process this PDF.')
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  async function deleteSelectedPdf() {
    if (!selectedPdfId) return
    setError('')
    try {
      await requestPdfApi(`/pdfs/${selectedPdfId}`, { method: 'DELETE' })
      setPdfs((current) => current.filter((pdf) => pdf._id !== selectedPdfId))
      setSelectedPdfId('')
    } catch (requestError) {
      setError(requestError.message || 'Unable to delete this PDF.')
    }
  }

  async function askQuestion(event) {
    event.preventDefault()
    const text = question.trim()
    if (!text || asking || pdfs.length === 0) return

    setError('')
    setQuestion('')
    setMessages((current) => [...current, { role: 'user', text }])
    setAsking(true)
    try {
      const result = await requestPdfApi('/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: text, pdfId: selectedPdfId || null, topK: 5 }),
      })
      setMessages((current) => [...current, {
        role: 'assistant',
        text: result.answer,
        sources: result.sources || [],
      }])
    } catch (requestError) {
      setError(requestError.message || 'Unable to generate an answer.')
    } finally {
      setAsking(false)
    }
  }

  const activePdf = pdfs.find((pdf) => pdf._id === selectedPdfId)

  function toggleWidget() {
    if (isOpen) {
      setIsOpen(false)
      return
    }
    setLoadingLibrary(true)
    setError('')
    setIsOpen(true)
  }

  return (
    <div className="pdf-chat-widget">
      {isOpen && (
        <section className="pdf-chat-panel" aria-label="PDF AI assistant">
          <header className="pdf-chat-header">
            <span className="pdf-chat-avatar"><Bot size={19} /></span>
            <div className="pdf-chat-heading">
              <strong>PDF assistant</strong>
              <span>
                {providerConfigured === false
                  ? `${provider} API key is missing on the server`
                  : provider ? `Powered by ${provider}` : 'Ask questions about your PDFs'}
              </span>
            </div>
            <button
              className="pdf-chat-icon-button"
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close PDF assistant"
            >
              <X size={18} />
            </button>
          </header>

          <div className="pdf-chat-library">
            <label className="sr-only" htmlFor="pdf-chat-scope">PDF to search</label>
            <select
              id="pdf-chat-scope"
              value={selectedPdfId}
              onChange={(event) => setSelectedPdfId(event.target.value)}
              disabled={loadingLibrary || pdfs.length === 0}
            >
              <option value="">All uploaded PDFs ({pdfs.length})</option>
              {pdfs.map((pdf) => (
                <option key={pdf._id} value={pdf._id}>{pdf.filename}</option>
              ))}
            </select>
            <input
              ref={fileInputRef}
              className="sr-only"
              type="file"
              accept="application/pdf,.pdf"
              onChange={(event) => uploadPdf(event.target.files?.[0])}
            />
            <button
              className="pdf-chat-icon-button"
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              aria-label="Upload a PDF"
              title="Upload a PDF"
            >
              {uploading ? <LoaderCircle className="spin-icon" size={17} /> : <Paperclip size={17} />}
            </button>
            {activePdf && (
              <button
                className="pdf-chat-icon-button pdf-chat-delete"
                type="button"
                onClick={deleteSelectedPdf}
                aria-label={`Delete ${activePdf.filename}`}
                title="Delete selected PDF"
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>

          <div className="pdf-chat-messages" aria-live="polite">
            {loadingLibrary ? (
              <p className="pdf-chat-empty"><LoaderCircle className="spin-icon" size={18} /> Loading PDFs…</p>
            ) : messages.length === 0 ? (
              <div className="pdf-chat-empty">
                <FileText size={25} />
                <strong>{pdfs.length ? 'Ready to help' : 'Start with a PDF'}</strong>
                <span>
                  {pdfs.length
                    ? 'Ask a question and I’ll answer from your documents with source citations.'
                    : 'Upload a PDF to get grounded answers with page citations.'}
                </span>
              </div>
            ) : messages.map((message, index) => (
              <article className={`pdf-chat-message ${message.role}`} key={`${index}-${message.text.slice(0, 20)}`}>
                <p>{message.text}</p>
                {message.sources?.length > 0 && (
                  <details className="pdf-chat-sources">
                    <summary><ChevronDown size={14} /> Sources ({message.sources.length})</summary>
                    {message.sources.map((source) => (
                      <div className="pdf-chat-source" key={`${source.pdfId}-${source.chunkIndex}`}>
                        <strong>[{source.sourceNumber}] {source.filename}</strong>
                        <span>Page {source.pageNumber} · {source.excerpt}</span>
                      </div>
                    ))}
                  </details>
                )}
              </article>
            ))}
            {asking && (
              <p className="pdf-chat-pending"><LoaderCircle className="spin-icon" size={16} /> Searching PDFs…</p>
            )}
            <div ref={chatEndRef} />
          </div>

          {error && <p className="pdf-chat-error" role="alert">{error}</p>}

          <form className="pdf-chat-form" onSubmit={askQuestion}>
            <input
              aria-label="Ask about your PDF"
              placeholder={pdfs.length ? 'Ask about your PDFs…' : 'Upload a PDF first'}
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              disabled={asking || pdfs.length === 0}
            />
            <button type="submit" disabled={asking || !question.trim() || pdfs.length === 0} aria-label="Send question">
              {asking ? <LoaderCircle className="spin-icon" size={17} /> : <Send size={17} />}
            </button>
          </form>
        </section>
      )}

      <button
        className={`pdf-chat-launcher${isOpen ? ' is-open' : ''}`}
        type="button"
        onClick={toggleWidget}
        aria-label={isOpen ? 'Close PDF assistant' : 'Open PDF assistant'}
        aria-expanded={isOpen}
      >
        {isOpen ? <X size={21} /> : <MessageCircle size={22} />}
      </button>
    </div>
  )
}
