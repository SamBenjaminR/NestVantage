
import { useEffect, useState } from 'react'
import api from '../api/axiosConfig'
import ReactMarkdown from 'react-markdown'
import { Handshake, RefreshCw, Phone, User, Clock } from 'lucide-react'

const API_URL = '/handoffs'

function Handoffs() {
  const [handoffs, setHandoffs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionLoading, setActionLoading] = useState(null)

  const [selectedConversation, setSelectedConversation] = useState(null)
  const [conversationMessages, setConversationMessages] = useState([])
  const [conversationLoading, setConversationLoading] = useState(false)

  const fetchHandoffs = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await api.get(API_URL)
      setHandoffs(response.data)
    } catch (err) {
      setError('Unable to load handoff requests. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchHandoffs()
  }, [])

  const handleAction = async (handoffId, action) => {
    try {
      setActionLoading(handoffId)
      setError('')

      await api.post(`${API_URL}/${handoffId}/${action}`)
      await fetchHandoffs()
    } catch (err) {
      setError(
        err.response?.data?.error ||
        'Unable to update the handoff request.'
      )
    } finally {
      setActionLoading(null)
    }
  }

  const handleViewConversation = async (handoff) => {
    setSelectedConversation(handoff)
    setConversationMessages([])
    setConversationLoading(true)

    try {
      const response = await api.get(
        `${API_URL}/${handoff.handoffId}/messages`
      )
      setConversationMessages(response.data)
    } catch (error) {
      console.error('Failed to load conversation:', error)
      alert('Unable to load conversation history. Please try again.')
      setSelectedConversation(null)
    } finally {
      setConversationLoading(false)
    }
  }

  const getStatusStyle = (status) => {
    const styles = {
      PENDING: 'bg-[var(--surface-secondary)] text-[var(--text-primary)] border border-[var(--border-color)]',
      ASSIGNED: 'bg-[var(--surface-elevated)] text-[var(--text-primary)] border border-[var(--border-color)]',
      ACCEPTED: 'bg-[var(--accent)] text-white',
      RESOLVED: 'bg-[var(--brand-cream)] text-[var(--brand-brown)]',
    }

    return styles[status] || 'bg-[var(--surface-secondary)] text-[var(--text-primary)]'
  }

  const primaryButton =
    'rounded-lg bg-[var(--accent)] px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-50'

  const secondaryButton =
    'flex items-center gap-2 rounded-lg border border-[var(--border-color)] bg-[var(--surface-secondary)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-elevated)] disabled:opacity-50'

  return (
    <main className="min-w-0 flex-1 bg-[var(--app-bg)] p-4 text-[var(--text-on-canvas)] sm:p-8">
      <div className="mx-auto max-w-6xl">

        {/* Header */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <Handshake size={28} className="text-[var(--accent)]" />
              <h1 className="text-2xl font-bold text-[var(--text-on-canvas)]">
                Sales Handoffs
              </h1>
            </div>

            <p className="mt-2 text-sm text-[var(--text-on-canvas)] opacity-75">
              Manage buyer requests transferred from the AI assistant.
            </p>
          </div>

          <button
            onClick={fetchHandoffs}
            disabled={loading}
            className={secondaryButton}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-5 rounded-lg border border-[var(--accent)] bg-[var(--surface)] p-4 text-sm text-[var(--text-primary)]">
            {error}
          </div>
        )}

        {/* Loading */}
        {loading ? (
          <div className="rounded-xl border border-[var(--border-color)] bg-[var(--surface)] p-10 text-center text-[var(--text-primary)]">
            Loading handoff requests...
          </div>
        ) : handoffs.length === 0 ? (
          <div className="rounded-xl border border-[var(--border-color)] bg-[var(--surface)] p-10 text-center">
            <Handshake
              size={36}
              className="mx-auto text-[var(--text-secondary)]"
            />
            <p className="mt-3 font-medium text-[var(--text-primary)]">
              No handoff requests yet
            </p>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Buyer requests transferred from the AI assistant will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {handoffs.map((handoff) => (
              <div
                key={handoff.handoffId}
                className="rounded-xl border border-[var(--border-color)] bg-[var(--surface)] p-6 shadow-sm transition-colors"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                      {handoff.buyerName}
                    </h2>

                    <p className="mt-1 text-sm text-[var(--text-secondary)]">
                      Handoff #{handoff.handoffId}
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(handoff.status)}`}
                  >
                    {handoff.status}
                  </span>
                </div>

                {/* Contact Information */}
                <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <div className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
                    <Phone size={16} className="text-[var(--accent)]" />
                    {handoff.phone || 'Not available'}
                  </div>

                  <div className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
                    <User size={16} className="text-[var(--accent)]" />
                    {handoff.executiveName}
                  </div>

                  <div className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
                    <Clock size={16} className="text-[var(--accent)]" />
                    {handoff.requestedAt
                      ? new Date(handoff.requestedAt).toLocaleString()
                      : 'Time unavailable'}
                  </div>
                </div>

                {/* Buyer Details */}
                <div className="mt-4 rounded-lg border border-[var(--border-color)] bg-[var(--surface-secondary)] p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                    Buyer Details
                  </p>

                  <p className="mt-2 text-sm text-[var(--text-primary)]">
                    <strong>Budget:</strong> {handoff.budget || 'Not specified'}
                  </p>

                  <p className="mt-1 text-sm text-[var(--text-primary)]">
                    <strong>Requirements:</strong>{' '}
                    {handoff.requirements || 'Not provided yet'}
                  </p>

                  <p className="mt-1 text-sm text-[var(--text-primary)]">
                    <strong>Language:</strong> {handoff.language || 'Not specified'}
                  </p>
                </div>

                {/* AI Summary */}
                <div className="mt-4">
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    AI Conversation Summary
                  </p>

                  <div className="mt-2 rounded-lg border border-[var(--border-color)] bg-[var(--surface-secondary)] p-4 text-sm leading-relaxed text-[var(--text-primary)] [&_p]:mb-2 [&_ul]:mb-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:mb-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:mb-1 [&_strong]:font-bold [&_strong]:text-[var(--text-primary)]">
                    <ReactMarkdown>
                      {handoff.summary || 'No summary available.'}
                    </ReactMarkdown>
                  </div>
                </div>

                {/* Actions */}
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  {handoff.status === 'ASSIGNED' && (
                    <button
                      onClick={() => handleAction(handoff.handoffId, 'accept')}
                      disabled={actionLoading === handoff.handoffId}
                      className={primaryButton}
                    >
                      {actionLoading === handoff.handoffId
                        ? 'Processing...'
                        : 'Accept Handoff'}
                    </button>
                  )}

                  {handoff.status === 'ACCEPTED' && (
                    <button
                      onClick={() => handleAction(handoff.handoffId, 'resolve')}
                      disabled={actionLoading === handoff.handoffId}
                      className={primaryButton}
                    >
                      {actionLoading === handoff.handoffId
                        ? 'Processing...'
                        : 'Resolve Handoff'}
                    </button>
                  )}

                  {handoff.status === 'RESOLVED' && (
                    <span className="text-sm font-medium text-[var(--text-secondary)]">
                      This handoff has been resolved.
                    </span>
                  )}

                  {handoff.status === 'PENDING' && (
                    <span className="text-sm text-[var(--text-secondary)]">
                      Awaiting sales executive assignment.
                    </span>
                  )}

                  <div className="mt-2 flex w-full justify-end">
                    <button
                      onClick={() => handleViewConversation(handoff)}
                      className={primaryButton}
                    >
                      View Conversation
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Conversation Modal */}
      {selectedConversation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[var(--border-color)] bg-[var(--surface)] shadow-xl">

            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-[var(--border-color)] p-5">
              <div>
                <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                  Conversation with {selectedConversation.buyerName}
                </h2>
                <p className="text-sm text-[var(--text-secondary)]">
                  Handoff #{selectedConversation.handoffId}
                </p>
              </div>

              <button
                onClick={() => setSelectedConversation(null)}
                className="rounded-lg px-3 py-2 text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-elevated)]"
              >
                ✕
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 space-y-4 overflow-y-auto bg-[var(--app-bg)] p-5">

              {conversationLoading && (
                <p className="text-center text-[var(--text-on-canvas)]">
                  Loading conversation...
                </p>
              )}

              {!conversationLoading && conversationMessages.length === 0 && (
                <p className="text-center text-[var(--text-on-canvas)]">
                  No conversation messages found.
                </p>
              )}

              {!conversationLoading && conversationMessages.map((message, index) => (
                <div
                  key={index}
                  className={`flex ${
                    message.sender === 'BUYER'
                      ? 'justify-end'
                      : 'justify-start'
                  }`}
                >
                  <div
                    className={`max-w-[80%] rounded-xl p-4 shadow-sm ${
                      message.sender === 'BUYER'
                        ? 'bg-[var(--accent)] text-white'
                        : 'border border-[var(--border-color)] bg-[var(--surface)] text-[var(--text-primary)]'
                    }`}
                  >
                    <p className="mb-1 text-xs font-semibold opacity-75">
                      {message.sender === 'BUYER' ? 'BUYER' : 'AI ASSISTANT'}
                    </p>

                    <p className="whitespace-pre-wrap text-sm">
                      {message.message}
                    </p>

                    <p className="mt-2 text-right text-xs opacity-70">
                      {new Date(message.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Modal Footer */}
            <div className="border-t border-[var(--border-color)] p-4 text-right">
              <button
                onClick={() => setSelectedConversation(null)}
                className={primaryButton}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}

export default Handoffs
