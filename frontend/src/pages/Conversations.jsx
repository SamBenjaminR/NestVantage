import { useState } from 'react'
import api from '../api/axiosConfig'
import {
  Bot,
  User,
  Send,
  Languages,
  Phone,
  Building2,
  MessageCircle,
  CalendarDays,
  Sparkles,
  Headphones,
} from 'lucide-react'

const greetings = {
  English:
    "Hello! Welcome to NestVantage. I'm your property assistant. I can help you explore our 2 BHK and 3 BHK apartments, understand the available price range, and arrange a site visit. What would you like to know?",
  Hindi:
    'नमस्ते! NestVantage में आपका स्वागत है। मैं आपकी प्रॉपर्टी असिस्टेंट हूँ। मैं आपको 2 BHK और 3 BHK अपार्टमेंट और उपलब्ध कीमतों की जानकारी दे सकती हूँ। आप क्या जानना चाहेंगे?',
  Gujarati:
    'નમસ્તે! NestVantage માં આપનું સ્વાગત છે. હું તમારી પ્રોપર્ટી સહાયક છું. હું તમને 2 BHK અને 3 BHK એપાર્ટમેન્ટ અને ઉપલબ્ધ કિંમતની માહિતી આપી શકું છું. તમે શું જાણવા માંગો છો?',
}

const quickQuestions = [
  'What apartment types are available?',
  'What is the price range?',
  'I want to book a site visit',
]

function Conversations() {
  const [language, setLanguage] = useState('English')
  const [message, setMessage] = useState('')
  const [buyerName, setBuyerName] = useState('')
  const [budget, setBudget] = useState('')
  const [requirements, setRequirements] = useState('')
  const [handoff, setHandoff] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [conversationId, setConversationId] = useState(null)
  const [phone, setPhone] = useState('')
  const [isHandoffLoading, setIsHandoffLoading] = useState(false)
  const [handoffStatus, setHandoffStatus] = useState('')
  const [handoffExecutive, setHandoffExecutive] = useState('')

  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'bot',
      text: greetings.English,
    },
  ])

  function changeLanguage(nextLanguage) {
    setLanguage(nextLanguage)
    setMessages([
      {
        id: Date.now(),
        sender: 'bot',
        text: greetings[nextLanguage],
      },
    ])
  }

  async function sendMessage(textToSend = message) {
    const cleanMessage = textToSend.trim()
    if (!cleanMessage || isLoading) return

    const buyerMessage = {
      id: Date.now(),
      sender: 'buyer',
      text: cleanMessage,
    }

    // Include recent turns so Gemini can understand follow-up questions.
    const recentConversation = messages
      .slice(-8)
      .map(
        (item) =>
          `${item.sender === 'buyer' ? 'Buyer' : 'Assistant'}: ${item.text}`
      )
      .join('\n')

    setMessages((current) => [...current, buyerMessage])
    setMessage('')
    setIsLoading(true)

    try {
      const response = await api.post('/ai/chat', {
        message: cleanMessage,
        conversationId,
        buyerName: buyerName.trim() || null,
        budget: budget || null,
        requirements: requirements.trim() || null,
        language,
        context: `Continue this conversation using only the approved project facts. If a detail is not in the approved facts, say that the sales team must confirm it.

Recent conversation:
${recentConversation}`,
      })

      setConversationId(response.data.conversationId)

      const botMessage = {
        id: Date.now() + 1,
        sender: 'bot',
        text: response.data.reply,
      }

      setMessages((current) => [...current, botMessage])
    } catch (error) {
      const errorMessage =
        error.response?.data?.error ||
        'I could not connect to the AI assistant right now. Please try again.'

      setMessages((current) => [
        ...current,
        {
          id: Date.now() + 1,
          sender: 'bot',
          text: errorMessage,
        },
      ])
    } finally {
      setIsLoading(false)
    }
  }

  async function requestHuman() {
    if (!conversationId) {
      setMessages((current) => [
        ...current,
        {
          id: Date.now(),
          sender: 'bot',
          text: 'Please send at least one message before requesting a sales executive.',
        },
      ])
      return
    }

    if (!buyerName.trim()) {
      alert('Please enter your name in Buyer details.')
      return
    }

    if (!/^[0-9]{10}$/.test(phone.trim())) {
      alert('Please enter a valid 10-digit phone number.')
      return
    }

    if (isHandoffLoading || handoff) return

    setIsHandoffLoading(true)

    setMessages((current) => [
      ...current,
      {
        id: Date.now(),
        sender: 'buyer',
        text: 'I would like to speak to a human sales executive.',
      },
    ])

    try {
      const response = await api.post('/handoffs', {
        conversationId,
        phone: phone.trim(),
      })

      const { status, executiveName } = response.data

      setHandoff(true)
      setHandoffStatus(status)
      setHandoffExecutive(executiveName)

      const confirmation =
        status === 'ASSIGNED'
          ? `Your request has been successfully assigned to ${executiveName}. The sales team can now review your conversation and contact you.`
          : 'Your request has been saved successfully. No sales executive is currently available, so your request is waiting for manual assignment.'

      setMessages((current) => [
        ...current,
        {
          id: Date.now() + 1,
          sender: 'bot',
          text: confirmation,
        },
      ])
    } catch (error) {
      const errorMessage =
        error.response?.data?.error ||
        'Unable to submit your request right now. Please try again.'

      setMessages((current) => [
        ...current,
        {
          id: Date.now() + 1,
          sender: 'bot',
          text: errorMessage,
        },
      ])
    } finally {
      setIsHandoffLoading(false)
    }
  }

  const inputClass =
    'w-full rounded-lg border border-[var(--border-color)] bg-[var(--input-bg)] px-3 py-2.5 text-sm text-[var(--input-text)] placeholder:opacity-60 outline-none focus:ring-2 focus:ring-[var(--accent)]'

  const panelClass =
    'rounded-2xl border border-[var(--border-color)] bg-[var(--surface)] text-[var(--text-primary)] shadow-sm'

  return (
    <main className="min-w-0 flex-1 bg-[var(--app-bg)] p-5 text-[var(--text-on-canvas)] md:p-8">
      <div className="mx-auto max-w-7xl">
        {/* Page Header */}
        <div className="mb-7">
          <div className="flex items-center gap-2 text-sm font-medium text-[var(--accent)]">
            <Sparkles size={16} />
            NestVantage AI Assistant
          </div>

          <h1 className="mt-2 text-3xl font-bold text-[var(--text-on-canvas)]">
            AI Conversations
          </h1>

          <p className="mt-1 text-sm text-[var(--text-on-canvas)] opacity-70">
            Help property buyers get information and connect with your sales team.
          </p>
        </div>

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">

          {/* Chat Section */}
          <section className={`${panelClass} overflow-hidden`}>
            {/* Chat Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-color)] p-4">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-[var(--accent)] p-3 text-white">
                  <Bot size={23} />
                </div>

                <div>
                  <h2 className="font-semibold">
                    NestVantage Assistant
                  </h2>

                  <p className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                    <span className="inline-block h-2 w-2 rounded-full bg-[var(--accent)]" />
                    Gemini AI assistant
                  </p>
                </div>
              </div>

              {/* Language Selector */}
              <div className="flex items-center gap-2">
                <Languages
                  size={17}
                  className="text-[var(--text-secondary)]"
                />

                <select
                  value={language}
                  onChange={(event) => changeLanguage(event.target.value)}
                  className="rounded-lg border border-[var(--border-color)] bg-[var(--input-bg)] px-3 py-2 text-sm text-[var(--input-text)] outline-none focus:ring-2 focus:ring-[var(--accent)]"
                >
                  <option>English</option>
                  <option>Hindi</option>
                  <option>Gujarati</option>
                </select>
              </div>
            </div>

            {/* Chat Messages */}
<div
  className="flex h-[430px] flex-col gap-5 overflow-y-auto p-5 transition-colors duration-300"
  style={{
    backgroundColor: 'var(--chat-canvas)',
    borderColor: 'var(--chat-divider)',
  }}
>
  {messages.map((item) => (
    <div
      key={item.id}
      className={`flex items-start gap-3 ${
        item.sender === 'buyer'
          ? 'justify-end'
          : 'justify-start'
      }`}
    >
      {item.sender === 'bot' && (
        <div className="shrink-0 rounded-full bg-[var(--surface)] p-2.5 text-[var(--text-primary)] shadow-sm">
          <Bot size={17} />
        </div>
      )}

      <div
        className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-6 shadow-sm ${
          item.sender === 'buyer'
            ? 'rounded-br-sm bg-[var(--accent)] text-white'
            : 'rounded-bl-sm border border-[var(--border-color)] bg-[var(--surface)] text-[var(--text-primary)]'
        }`}
      >
        {item.text}
      </div>

      {item.sender === 'buyer' && (
        <div className="shrink-0 rounded-full bg-[var(--surface)] p-2.5 text-[var(--text-primary)] shadow-sm">
          <User size={17} />
        </div>
      )}
    </div>
  ))}

  {isLoading && (
    <div className="flex items-start gap-3">
      <div className="shrink-0 rounded-full bg-[var(--surface)] p-2.5 text-[var(--text-primary)] shadow-sm">
        <Bot size={17} />
      </div>

      <div className="rounded-2xl rounded-bl-sm border border-[var(--border-color)] bg-[var(--surface)] px-4 py-3 text-sm text-[var(--text-secondary)] shadow-sm">
        Gemini is typing...
      </div>
    </div>
  )}
</div>

            {/* Chat Input */}
            <div className="border-t border-[var(--border-color)] p-4">
              <p className="mb-2 text-xs font-medium text-[var(--text-secondary)]">
                Suggested questions
              </p>

              <div className="mb-4 flex flex-wrap gap-2">
                {quickQuestions.map((question) => (
                  <button
                    key={question}
                    type="button"
                    onClick={() => sendMessage(question)}
                    disabled={isLoading}
                    className="rounded-full border border-[var(--border-color)] bg-[var(--surface-secondary)] px-3 py-2 text-xs text-[var(--text-primary)] transition-colors hover:bg-[var(--accent)] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {question}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(event) => {
                  event.preventDefault()
                  sendMessage()
                }}
                className="flex gap-2"
              >
                <input
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  placeholder="Type your message..."
                  className="min-w-0 flex-1 rounded-xl border border-[var(--border-color)] bg-[var(--input-bg)] px-4 py-3 text-sm text-[var(--input-text)] placeholder:opacity-60 outline-none focus:ring-2 focus:ring-[var(--accent)]"
                />

                <button
                  type="submit"
                  disabled={isLoading}
                  className="rounded-xl bg-[var(--accent)] px-4 text-white transition-colors hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
                  aria-label="Send message"
                >
                  <Send size={18} />
                </button>
              </form>

              {/* Human Handoff */}
              <button
                type="button"
                onClick={requestHuman}
                disabled={handoff || isHandoffLoading || isLoading}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--accent)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--accent)] hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Headphones size={17} />

                {isHandoffLoading
                  ? 'Submitting request...'
                  : handoff
                    ? `Request ${handoffStatus}`
                    : 'Talk to a human'}
              </button>

              {handoff && (
                <div className="mt-3 rounded-xl border border-[var(--accent)] bg-[var(--surface-secondary)] p-3 text-sm">
                  <p className="font-semibold">
                    Human handoff: {handoffStatus}
                  </p>

                  <p className="mt-1 text-[var(--text-secondary)]">
                    Sales executive: {handoffExecutive}
                  </p>
                </div>
              )}
            </div>
          </section>

          {/* Right Sidebar */}
          <aside className="space-y-5">

            {/* Buyer Details */}
            <section className={`${panelClass} p-5`}>
              <div className="mb-4 flex items-center gap-2">
                <User size={19} className="text-[var(--accent)]" />

                <h2 className="font-semibold">
                  Buyer details
                </h2>
              </div>

              <label className="mb-1 block text-sm font-medium text-[var(--text-secondary)]">
                Buyer name
              </label>

              <input
                value={buyerName}
                onChange={(event) => setBuyerName(event.target.value)}
                placeholder="Enter buyer name"
                className={`${inputClass} mb-4`}
              />

              <label className="mb-1 block text-sm font-medium text-[var(--text-secondary)]">
                Phone number
              </label>

              <input
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="Enter 10-digit phone number"
                maxLength={10}
                className={`${inputClass} mb-4`}
              />

              <label className="mb-1 block text-sm font-medium text-[var(--text-secondary)]">
                Budget range
              </label>

              <select
                value={budget}
                onChange={(event) => setBudget(event.target.value)}
                className={`${inputClass} mb-4`}
              >
                <option value="">Select budget</option>
                <option>₹65 lakh – ₹80 lakh</option>
                <option>₹80 lakh – ₹1 crore</option>
                <option>₹1 crore – ₹1.2 crore</option>
                <option>Not decided</option>
              </select>

              <label className="mb-1 block text-sm font-medium text-[var(--text-secondary)]">
                Requirements
              </label>

              <textarea
                value={requirements}
                onChange={(event) => setRequirements(event.target.value)}
                placeholder="Preferred BHK, location, requirements..."
                rows={3}
                className={`${inputClass} resize-none`}
              />

              <p className="mt-3 text-xs text-[var(--text-secondary)]">
                Buyer details are saved when a human handoff is requested.
              </p>
            </section>

            {/* Project Information */}
            <section className={`${panelClass} p-5`}>
              <h2 className="mb-3 font-semibold">
                Project information
              </h2>

              <div className="space-y-3 text-sm text-[var(--text-secondary)]">
                <div className="flex items-center gap-3">
                  <Building2 size={17} className="text-[var(--accent)]" />
                  2 residential projects
                </div>

                <div className="flex items-center gap-3">
                  <MessageCircle size={17} className="text-[var(--accent)]" />
                  2 BHK and 3 BHK apartments
                </div>

                <div className="flex items-center gap-3">
                  <CalendarDays size={17} className="text-[var(--accent)]" />
                  Site visits by appointment
                </div>

                <div className="flex items-center gap-3">
                  <Phone size={17} className="text-[var(--accent)]" />
                  Sales team follow-up
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-[var(--border-color)] bg-[var(--surface-secondary)] p-3">
                <p className="text-xs font-medium text-[var(--text-secondary)]">
                  Indicative price range
                </p>

                <p className="mt-1 text-lg font-bold text-[var(--accent)]">
                  ₹65 lakh – ₹1.2 crore
                </p>

                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Exact pricing and availability must be confirmed by sales.
                </p>
              </div>
            </section>
          </aside>
        </div>

        {/* Prototype Notice */}
        <p className="mt-4 text-xs text-[var(--text-on-canvas)] opacity-60">
          Prototype notice: Gemini generates chat replies using approved
          project facts. Human handoff requests are saved in the database
          and assigned to available sales executives.
        </p>
      </div>
    </main>
  )
}

export default Conversations