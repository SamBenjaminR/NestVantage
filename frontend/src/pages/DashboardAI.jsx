
import { useState } from 'react'
import {
  MessageCircle,
  Send,
  Sparkles,
  Trash2,
  ArrowLeft,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import api from '../api/axiosConfig'

function DashboardAI() {
  const navigate = useNavigate()

  const [messages, setMessages] = useState([])
  const [question, setQuestion] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const suggestions = [
    'How is our lead performance?',
    'Which lead sources generate the most enquiries?',
    'Summarise our site visit performance.',
    'How much have we spent on marketing this month?',
  ]

  async function sendMessage(text = question) {
    const userMessage = text.trim()

    if (!userMessage || loading) return

    setError('')
    setQuestion('')

    const previousMessages = messages

    setMessages(previous => [
      ...previous,
      { role: 'user', content: userMessage },
    ])

    setLoading(true)

    try {
      const context = previousMessages
        .slice(-8)
        .map(item =>
          `${item.role === 'user' ? 'User' : 'Assistant'}: ${item.content}`
        )
        .join('\n')

      const response = await api.post('/ai/dashboard-chat', {
        message: userMessage,
        context,
      })

      setMessages(previous => [
        ...previous,
        {
          role: 'assistant',
          content: response.data.reply || 'No response received.',
        },
      ])
    } catch (err) {
      console.error('Dashboard AI error:', err)

      setError(
        err.response?.data?.error ||
        'Unable to reach Business AI. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  function handleSubmit(event) {
    event.preventDefault()
    sendMessage()
  }

  return (
    <main className="min-w-0 flex-1 bg-[var(--app-bg)] p-4 sm:p-6 lg:p-8">
      {/* Page heading */}
      <header className="mb-6">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="mb-5 flex items-center gap-2 text-sm text-[var(--text-on-canvas)] opacity-70 transition hover:opacity-100"
        >
          <ArrowLeft size={17} />
          Back to Dashboard
        </button>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-[var(--surface)] p-3 text-[var(--accent)]">
                <Sparkles size={24} />
              </div>

              <div>
                <h1 className="text-2xl font-bold text-[var(--text-on-canvas)]">
                  Business AI
                </h1>

                <p className="mt-1 text-sm text-[var(--text-on-canvas)] opacity-70">
                  Your role-aware NestVantage business assistant
                </p>
              </div>
            </div>
          </div>

          <span className="rounded-full border border-[var(--border-color)] bg-[var(--surface)] px-4 py-2 text-xs font-medium text-[var(--text-primary)]">
            Read-only assistant
          </span>
        </div>
      </header>

      {/* Chat panel */}
      <section className="flex min-h-[600px] flex-col overflow-hidden rounded-xl border border-[var(--border-color)] bg-[var(--surface)] text-[var(--text-primary)] shadow-sm">
        {/* Chat header */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border-color)] p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[var(--surface-elevated)] p-3 text-[var(--accent)]">
              <MessageCircle size={21} />
            </div>

            <div>
              <h2 className="font-semibold">
                NestVantage Business Assistant
              </h2>

              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Ask about business performance and operations
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setMessages([])
              setError('')
              setQuestion('')
            }}
            disabled={loading || messages.length === 0}
            title="Clear conversation"
            className="rounded-lg p-2 text-[var(--text-secondary)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--hover-text)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Trash2 size={18} />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 space-y-4 p-4 sm:p-6">
          {messages.length === 0 ? (
            <div className="mx-auto max-w-3xl py-8">
              <div className="mb-8 flex items-start gap-3">
                <div className="rounded-lg bg-[var(--surface-elevated)] p-2 text-[var(--accent)]">
                  <Sparkles size={20} />
                </div>

                <div>
                  <h3 className="text-base font-semibold">
                    How can I help with your business?
                  </h3>

                  <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                    Ask questions about leads, site visits, marketing
                    spend, sales handoffs, and business performance.
                    I use information permitted for your account role.
                  </p>
                </div>
              </div>

              <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                Suggested questions
              </p>

              <div className="grid gap-3 sm:grid-cols-2">
                {suggestions.map(suggestion => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => sendMessage(suggestion)}
                    disabled={loading}
                    className="rounded-xl border border-[var(--border-color)] bg-[var(--surface-secondary)] p-4 text-left text-sm text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-50"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="mx-auto max-h-[550px] max-w-4xl space-y-5 overflow-y-auto pr-1">
              {messages.map((message, index) => (
                <div
                  key={index}
                  className={`flex ${
                    message.role === 'user'
                      ? 'justify-end'
                      : 'justify-start'
                  }`}
                >
                  <div
                    className={`max-w-[90%] rounded-xl px-4 py-3 text-sm leading-relaxed sm:max-w-[80%] ${
                      message.role === 'user'
                        ? 'bg-[var(--accent)] text-white'
                        : 'border border-[var(--border-color)] bg-[var(--surface-secondary)] text-[var(--text-primary)]'
                    }`}
                  >
                    {message.role === 'assistant' && (
                      <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-[var(--accent)]">
                        <Sparkles size={14} />
                        NestVantage AI
                      </div>
                    )}

                    <p className="whitespace-pre-wrap break-words">
                      {message.content}
                    </p>
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--accent)]" />
                  Analysing business data...
                </div>
              )}
            </div>
          )}

          {error && (
            <div className="mx-auto max-w-4xl rounded-lg border border-red-400/30 bg-red-500/10 p-3 text-sm text-red-400">
              {error}
            </div>
          )}
        </div>

        {/* Input */}
        <div className="border-t border-[var(--border-color)] p-4 sm:p-5">
          <form
            onSubmit={handleSubmit}
            className="mx-auto flex max-w-4xl items-center gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--input-bg)] p-2"
          >
            <input
              type="text"
              value={question}
              onChange={event => setQuestion(event.target.value)}
              placeholder="Ask about your business..."
              disabled={loading}
              className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-sm text-[var(--input-text)] outline-none placeholder:opacity-60"
            />

            <button
              type="submit"
              disabled={loading || !question.trim()}
              title="Send message"
              className="rounded-lg bg-[var(--accent)] p-2.5 text-white transition-colors hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Send size={18} />
            </button>
          </form>

          <p className="mt-3 text-center text-xs text-[var(--text-secondary)]">
            Read-only access. AI responses should be verified before
            making business decisions.
          </p>
        </div>
      </section>
    </main>
  )
}

export default DashboardAI
