import { useEffect, useRef, useState } from 'react'
import { MessageCircle, Radio, Send } from 'lucide-react'
import { io } from 'socket.io-client'

const apiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:3001/api').replace(/\/+$/, '')
const socketUrl = apiUrl.replace(/\/api$/, '')

function formatTime(dateString) {
  return new Date(dateString).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function mergeById(current, incoming, newestFirst = false) {
  const entries = new Map([...current, ...incoming].map((entry) => [entry._id, entry]))
  return [...entries.values()]
    .sort((left, right) => new Date(left.createdAt) - new Date(right.createdAt))
    .slice(-50)
    .sort((left, right) => newestFirst
      ? new Date(right.createdAt) - new Date(left.createdAt)
      : new Date(left.createdAt) - new Date(right.createdAt))
}

function WorkspaceLive({ user, isActive, onUnreadCountChange }) {
  const [tab, setTab] = useState('activity')
  const [connected, setConnected] = useState(false)
  const [activity, setActivity] = useState([])
  const [messages, setMessages] = useState([])
  const [draft, setDraft] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const activeRef = useRef(isActive)
  const messageListRef = useRef(null)
  const socketRef = useRef(null)

  useEffect(() => {
    activeRef.current = isActive
    if (isActive) onUnreadCountChange(0)
  }, [isActive, onUnreadCountChange])

  useEffect(() => {
    const socket = io(socketUrl, { withCredentials: true })
    socketRef.current = socket

    socket.on('connect', () => {
      setConnected(true)
      setError('')
      socket.emit('workspace:history', (result) => {
        if (result?.error) {
          setError(result.error)
          setLoading(false)
          return
        }
        setActivity((current) => mergeById(current, result.data.activity, true))
        setMessages((current) => mergeById(current, result.data.messages))
        setLoading(false)
      })
    })
    socket.on('disconnect', () => setConnected(false))
    socket.on('connect_error', (connectError) => {
      setConnected(false)
      setLoading(false)
      setError(connectError.message || 'Unable to connect to the live workspace.')
    })
    socket.on('workspace:activity', (entry) => {
      setActivity((current) => mergeById(current, [entry], true))
      if (!activeRef.current) onUnreadCountChange((count) => count + 1)
    })
    socket.on('workspace:message', (message) => {
      setMessages((current) => mergeById(current, [message]))
      if (message.author !== user.id && message.author !== user._id && !activeRef.current) {
        onUnreadCountChange((count) => count + 1)
      }
    })

    return () => {
      socketRef.current = null
      socket.disconnect()
    }
  }, [onUnreadCountChange, user.id, user._id])

  useEffect(() => {
    if (tab === 'chat' && messageListRef.current) {
      messageListRef.current.scrollTop = messageListRef.current.scrollHeight
    }
  }, [messages, tab])

  function sendMessage(event) {
    event.preventDefault()
    const text = draft.trim()
    if (!text || !connected || sending) return

    setSending(true)
    setError('')
    socketRef.current.timeout(5000).emit('workspace:message', { text }, (timeoutError, result) => {
      if (timeoutError) {
        setError('The message could not be confirmed. Check your connection and try again.')
        setSending(false)
        return
      }
      if (result?.error) setError(result.error)
      else setDraft('')
      setSending(false)
    })
  }

  return (
    <section className="page-content live-page" hidden={!isActive}>
      <div className="welcome-row">
        <div>
          <h1>Live workspace</h1>
          <p className="welcome-subtitle">Follow team activity and talk with your workspace in real time.</p>
        </div>
        <span className={`live-status${connected ? ' live-status-connected' : ''}`} role="status">
          <Radio size={15} /> {connected ? 'Live' : 'Offline'}
        </span>
      </div>

      <section className="live-panel">
        <div className="live-tabs" role="tablist" aria-label="Workspace updates">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'activity'}
            className={tab === 'activity' ? 'live-tab live-tab-active' : 'live-tab'}
            onClick={() => setTab('activity')}
          >
            <Radio size={16} /> Activity
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'chat'}
            className={tab === 'chat' ? 'live-tab live-tab-active' : 'live-tab'}
            onClick={() => setTab('chat')}
          >
            <MessageCircle size={16} /> Team chat
          </button>
        </div>

        {error && <p className="live-error" role="alert">{error}</p>}
        {loading && <p className="live-empty" role="status">Connecting to your workspace…</p>}
        {!loading && tab === 'activity' && (
          activity.length
            ? (
              <ol className="live-activity-list">
                {activity.map((entry) => (
                  <li key={entry._id}>
                    <span className="live-avatar">{entry.actorName.slice(0, 1).toUpperCase()}</span>
                    <div className="live-entry-copy">
                      <p><strong>{entry.actorName}</strong> {entry.action} <strong>{entry.taskTitle}</strong></p>
                      <small>{entry.project} · {formatTime(entry.createdAt)}</small>
                    </div>
                  </li>
                ))}
              </ol>
            )
            : <p className="live-empty">No workspace activity yet. Task updates will show up here.</p>
        )}
        {!loading && tab === 'chat' && (
          <div className="live-chat">
            <ol className="live-message-list" ref={messageListRef} aria-live="polite">
              {messages.length
                ? messages.map((message) => {
                  const isOwnMessage = message.author === user.id || message.author === user._id
                  return (
                    <li key={message._id} className={isOwnMessage ? 'live-message live-message-own' : 'live-message'}>
                      <div className="live-message-meta">
                        <strong>{isOwnMessage ? 'You' : message.authorName}</strong>
                        <time dateTime={message.createdAt}>{formatTime(message.createdAt)}</time>
                      </div>
                      <p>{message.text}</p>
                    </li>
                  )
                })
                : <li className="live-empty">Start the conversation with your team.</li>}
            </ol>
            <form className="live-chat-form" onSubmit={sendMessage}>
              <label className="sr-only" htmlFor="workspace-message">Message your workspace</label>
              <input
                id="workspace-message"
                maxLength={1000}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="Write a message…"
                disabled={!connected || sending}
              />
              <button type="submit" className="button button-primary" disabled={!connected || sending || !draft.trim()}>
                <Send size={16} /><span>Send</span>
              </button>
            </form>
          </div>
        )}
      </section>
    </section>
  )
}

export default WorkspaceLive
