
import { useEffect, useRef, useState } from 'react';
import publicApi from '../api/publicApi';
import {
  Send,
  Bot,
  User,
  Building2,
  Phone,
  CalendarDays,
  Loader2,
  MapPin,
  Moon,
  Sun,
  CheckCircle2,
  Clock,
  X,
  MessageCircle,
  ArrowRight,
} from 'lucide-react';

const TOKEN_KEY = 'nestvantage_public_chat_token';

const quickQuestions = {
  English: [
    'Show 2 BHK options',
    'Show 3 BHK options',
    'Properties under ₹80 lakh',
    'Compare both projects',
  ],
  Hindi: [
    '2 BHK विकल्प दिखाएं',
    '3 BHK विकल्प दिखाएं',
    '₹80 लाख से कम की प्रॉपर्टी',
    'दोनों प्रोजेक्ट की तुलना करें',
  ],
  Gujarati: [
    '2 BHK વિકલ્પો બતાવો',
    '3 BHK વિકલ્પો બતાવો',
    '₹80 લાખથી ઓછી કિંમતની પ્રોપર્ટી',
    'બંને પ્રોજેક્ટની સરખામણી કરો',
  ],
};

const projects = [
  {
    name: 'Project 1',
    location: 'Ahmedabad, Gujarat',
    description:
      'Explore thoughtfully planned residential apartment options for your next home.',
    visual: 'visualOne',
  },
  {
    name: 'Project 2',
    location: 'Ahmedabad, Gujarat',
    description:
      'Discover another residential development and find an option that suits your needs.',
    visual: 'visualTwo',
  },
];

const getLocalDate = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

export default function BuyerChat() {
  const [accessToken, setAccessToken] = useState(
    () => sessionStorage.getItem(TOKEN_KEY) || ''
  );

  const [buyerName, setBuyerName] = useState('');
  const [phone, setPhone] = useState('');
  const [budget, setBudget] = useState('');
  const [requirements, setRequirements] = useState('');

  const [language, setLanguage] = useState('English');
  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem('nestvantage_buyer_theme') === 'dark'
  );
  useEffect(() => {
  localStorage.setItem(
    'nestvantage_buyer_theme',
    darkMode ? 'dark' : 'light'
  );
}, [darkMode]);
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [starting, setStarting] = useState(true);
  const [error, setError] = useState('');

  const [handoffLoading, setHandoffLoading] = useState(false);
  const [handoffComplete, setHandoffComplete] = useState(false);

  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingProject, setBookingProject] = useState('Project 1');
  const [bookingDate, setBookingDate] = useState('');
  const [availableSlots, setAvailableSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingConfirmation, setBookingConfirmation] = useState(false);
  const [bookingComplete, setBookingComplete] = useState(null);
  const [bookingError, setBookingError] = useState('');

  const messagesEndRef = useRef(null);
  const slotRequestRef = useRef(0);

  const colors = darkMode
    ? {
        page: '#211E1B',
        surface: '#49352B',
        secondary: '#5A4337',
        elevated: '#60483B',
        text: '#F6F0E5',
        muted: '#D8C8B6',
        canvasText: '#F6F0E5',
        border: '#765B4B',
        accent: '#C65D32',
        accentHover: '#E0784D',
        fieldBg: '#211E1B',
        fieldText: '#F6F0E5',
        fieldBorder: '#765B4B',
        cream: '#F6F0E5',
        errorBg: '#4B2924',
        errorText: '#FFD8CE',
        errorBorder: '#9B5141',
        successBg: '#294034',
        successText: '#D8F0DF',
        successBorder: '#527B60',
        statusBg: '#294034',
        statusText: '#BDE7C8',
        summaryMuted: '#D8C8B6',
      }
    : {
        page: '#F6F0E5',
        surface: '#49352B',
        secondary: '#5A4337',
        elevated: '#60483B',
        text: '#F6F0E5',
        muted: '#E0D3C2',
        canvasText: '#49352B',
        border: '#765B4B',
        accent: '#C65D32',
        accentHover: '#A94B28',
        fieldBg: '#F6F0E5',
        fieldText: '#49352B',
        fieldBorder: '#B9A18D',
        cream: '#F6F0E5',
        errorBg: '#FFF0E9',
        errorText: '#963D2D',
        errorBorder: '#E5B8A8',
        successBg: '#E7F2E8',
        successText: '#285C3B',
        successBorder: '#B5D2B8',
        statusBg: '#E7F2E8',
        statusText: '#285C3B',
        summaryMuted: '#765B4B',
      };

  const styles = createStyles(colors);

  useEffect(() => {
    startChat();
  }, []);

  useEffect(() => {
  window.scrollTo({
    top: 0,
    left: 0,
    behavior: 'instant',
  });
}, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  useEffect(() => {
    if (bookingOpen && bookingDate && bookingProject) {
      fetchAvailableSlots();
    }
  }, [bookingDate, bookingProject, bookingOpen]);

  useEffect(() => {
    if (!bookingOpen) return;

    const handleEscape = (event) => {
      if (event.key === 'Escape' && !bookingLoading) {
        setBookingOpen(false);
      }
    };

    document.addEventListener('keydown', handleEscape);
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = '';
    };
  }, [bookingOpen, bookingLoading]);

  const startChat = async () => {
    try {
      setStarting(true);
      const existingToken = sessionStorage.getItem(TOKEN_KEY);

      if (existingToken) {
        setAccessToken(existingToken);
        setMessages([
          {
            sender: 'AI',
            message:
              'Welcome back! How can I help you with your property search?',
          },
        ]);
      } else {
        const response = await publicApi.post('/public/chat/start', {
          language,
        });

        const token = response.data.accessToken;
        sessionStorage.setItem(TOKEN_KEY, token);
        setAccessToken(token);

        setMessages([
          {
            sender: 'AI',
            message: response.data.message,
          },
        ]);
      }
    } catch (err) {
      setError(
        err.response?.data?.error ||
          'Unable to start the chat. Please refresh and try again.'
      );
    } finally {
      setStarting(false);
    }
  };

  const sendMessage = async (event, quickQuestion) => {
    event?.preventDefault();

    const currentMessage = (quickQuestion ?? message).trim();

    if (!currentMessage || !accessToken || loading) return;

    setMessages((previous) => [
      ...previous,
      { sender: 'BUYER', message: currentMessage },
    ]);

    setMessage('');
    setLoading(true);
    setError('');

    try {
      const response = await publicApi.post('/public/chat/message', {
        accessToken,
        message: currentMessage,
        buyerName: buyerName.trim() || 'Website Visitor',
        budget,
        requirements,
        language,
      });

      setMessages((previous) => [
        ...previous,
        { sender: 'AI', message: response.data.reply },
      ]);
    } catch (err) {
      setMessages((previous) => [
        ...previous,
        {
          sender: 'AI',
          message:
            'Sorry, I could not process that message. Please try again.',
        },
      ]);

      setError(
        err.response?.data?.error || 'Unable to send your message.'
      );
    } finally {
      setLoading(false);
    }
  };

  const requestHandoff = async () => {
    if (!accessToken || handoffLoading || handoffComplete) return;

    if (!buyerName.trim()) {
      setBookingError('Please enter your name first.');
      return;
    }

    if (!/^[0-9]{10}$/.test(phone.trim())) {
      setBookingError('Enter a valid 10-digit phone number.');
      return;
    }

    setHandoffLoading(true);
    setBookingError('');

    try {
      const response = await publicApi.post('/public/chat/handoff', {
        accessToken,
        buyerName: buyerName.trim(),
        phone: phone.trim(),
        budget,
        requirements,
      });

      setHandoffComplete(true);

      setMessages((previous) => [
        ...previous,
        {
          sender: 'AI',
          message:
            `${response.data.message} ` +
            `Status: ${response.data.status}. ` +
            `Assigned to: ${response.data.executiveName}.`,
        },
      ]);
    } catch (err) {
      setBookingError(
        err.response?.data?.error ||
          'Unable to connect you with the sales team.'
      );
    } finally {
      setHandoffLoading(false);
    }
  };

  const fetchAvailableSlots = async () => {
    if (!bookingDate || !bookingProject) return;

    const requestId = ++slotRequestRef.current;

    setSlotsLoading(true);
    setAvailableSlots([]);
    setSelectedSlot('');
    setBookingConfirmation(false);
    setBookingError('');

    try {
      const response = await publicApi.get(
        '/public/site-visits/availability',
        {
          params: {
            projectName: bookingProject,
            visitDate: bookingDate,
          },
        }
      );

      if (requestId !== slotRequestRef.current) return;

      setAvailableSlots(response.data.slots || []);

      if (!response.data.slots?.length) {
        setBookingError(
          'No available slots for this date. Please select another date.'
        );
      }
    } catch (err) {
      if (requestId !== slotRequestRef.current) return;

      setBookingError(
        err.response?.data?.error ||
          'Unable to retrieve available slots. Please try again.'
      );
    } finally {
      if (requestId === slotRequestRef.current) {
        setSlotsLoading(false);
      }
    }
  };

  const canReviewBooking =
    buyerName.trim().length > 0 &&
    /^[0-9]{10}$/.test(phone.trim()) &&
    Boolean(selectedSlot) &&
    Boolean(bookingDate) &&
    Boolean(bookingProject);

  const confirmSiteVisit = async () => {
    if (!accessToken || bookingLoading) return;

    if (!canReviewBooking) {
      setBookingError(
        'Please complete your name, phone number, date and time selection.'
      );
      return;
    }

    setBookingLoading(true);
    setBookingError('');

    try {
      const response = await publicApi.post(
        '/public/site-visits/book',
        {
          accessToken,
          buyerName: buyerName.trim(),
          phone: phone.trim(),
          budget,
          requirements,
          projectName: bookingProject,
          visitDate: bookingDate,
          visitTime: selectedSlot,
        }
      );

      setBookingComplete(response.data);
      setBookingConfirmation(false);
      setSelectedSlot('');
      setAvailableSlots([]);
      setBookingError('');
    } catch (err) {
      const errorMessage =
        err.response?.data?.error ||
        'Unable to book your site visit. Please try again.';

      await fetchAvailableSlots();
      setBookingError(errorMessage);
    } finally {
      setBookingLoading(false);
    }
  };

  const resetBooking = () => {
    slotRequestRef.current += 1;
    setBookingComplete(null);
    setBookingDate('');
    setAvailableSlots([]);
    setSelectedSlot('');
    setBookingConfirmation(false);
    setBookingError('');
    setSlotsLoading(false);
  };

  const openBooking = (projectName = bookingProject) => {
    setBookingProject(projectName);
    setBookingComplete(null);
    setBookingDate('');
    setAvailableSlots([]);
    setSelectedSlot('');
    setBookingConfirmation(false);
    setBookingError('');
    setBookingOpen(true);
  };

  const closeBooking = () => {
    if (bookingLoading) return;
    slotRequestRef.current += 1;
    setSlotsLoading(false);
    setBookingOpen(false);
  };

  const handleQuickQuestion = (question) => {
    sendMessage(null, question);
  };

  if (starting) {
    return (
      <div style={styles.loadingPage}>
        <Loader2 size={30} className="spin" color={colors.accent} />
        <p>Connecting to NestVantage...</p>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <div style={styles.brand}>
          <div style={styles.logo}>
            <Building2 size={25} />
          </div>
          <div>
            <h2 style={styles.brandName}>NestVantage</h2>
            <p style={styles.tagline}>
              Smarter conversations. Better property decisions.
            </p>
          </div>
        </div>

        <div style={styles.headerActions}>
          <div style={styles.online}>
            <span style={styles.onlineDot} />
            Property Assistant
          </div>

          <select
            aria-label="Choose language"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            style={styles.headerSelect}
          >
            <option value="English">English</option>
            <option value="Hindi">हिन्दी</option>
            <option value="Gujarati">ગુજરાતી</option>
          </select>

          <button
            type="button"
            onClick={() => setDarkMode((previous) => !previous)}
            style={styles.themeButton}
            aria-label={
              darkMode ? 'Switch to light mode' : 'Switch to dark mode'
            }
          >
            {darkMode ? <Sun size={18} /> : <Moon size={18} />}
            {darkMode ? 'Light' : 'Dark'}
          </button>
        </div>
      </header>

      <main style={styles.main}>
        <section style={styles.intro}>
          <span style={styles.eyebrow}>REAL ESTATE INTELLIGENCE</span>
          <h1 style={styles.introTitle}>
            Find a home that feels right.
          </h1>
          <p style={styles.introDescription}>
            Explore our properties, understand your options, and get
            personalised assistance as you take the next step towards
            your new home.
          </p>
          <div style={styles.heroActions}>
            <button
              type="button"
              style={styles.heroButton}
              onClick={() =>
                document.getElementById('property-assistant')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'center', })
              }
            >
              <MessageCircle size={17} />
              Chat with our assistant
            </button>
            <button
              type="button"
              style={styles.heroSecondaryButton}
              onClick={() => openBooking()}
            >
              <CalendarDays size={17} />
              Schedule a site visit
            </button>
          </div>
        </section>

        <section style={styles.projectSection}>
          <div style={styles.projectSectionHeading}>
            <div>
              <span style={styles.eyebrow}>EXPLORE OUR DEVELOPMENTS</span>
              <h2 style={styles.projectSectionTitle}>
                Find your place to belong.
              </h2>
              <p style={styles.projectSectionDescription}>
                Explore our residential developments in Ahmedabad and
                discover the possibilities for your next home.
              </p>
            </div>
          </div>

          <div className="buyer-chat-project-grid" style={styles.projectGrid}>
            {projects.map((project) => (
              <article key={project.name} style={styles.projectCard}>
                <div
                  style={
                    project.visual === 'visualOne'
                      ? styles.projectVisualOne
                      : styles.projectVisualTwo
                  }
                >
                  <div style={styles.projectVisualSky} />
                  <div style={styles.projectBuilding}>
                    <div style={styles.buildingRoof} />
                    <div style={styles.buildingWindows}>
                      {Array.from({ length: 12 }).map((_, index) => (
                        <span key={index} style={styles.buildingWindow} />
                      ))}
                    </div>
                  </div>
                  <div style={styles.projectLandscape} />
                  <span style={styles.projectVisualLabel}>
                    RESIDENTIAL COLLECTION
                  </span>
                </div>

                <div style={styles.projectCardContent}>
                  <div style={styles.projectCardTop}>
                    <h3 style={styles.projectName}>{project.name}</h3>
                    <span style={styles.projectAvailable}>
                      Available to explore
                    </span>
                  </div>

                  <p style={styles.projectLocation}>
                    <MapPin size={14} />
                    {project.location}
                  </p>

                  <div style={styles.projectConfiguration}>
                    <Building2 size={16} />
                    2 &amp; 3 BHK Apartments
                  </div>

                  <p style={styles.projectDescription}>
                    {project.description}
                  </p>

                  <div style={styles.projectPrice}>
                    <span>Indicative portfolio price range</span>
                    <strong>₹65 lakh – ₹1.2 crore</strong>
                    <small>
                      Project-specific pricing must be confirmed by the
                      sales team.
                    </small>
                  </div>

                  <button
  type="button"
  style={styles.projectBookButton}
  onClick={() => {
    setBookingProject(project.name);
    resetBooking();

    document.getElementById('property-assistant')?.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    });
  }}
>
  <CalendarDays size={16} />
  Enquire About This Project
  <ArrowRight size={16} />
</button>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section id="property-assistant" style={styles.chatSection}>
          <div style={styles.chatSectionHeading}>
            <div>
              <span style={styles.eyebrow}>YOUR PROPERTY COMPANION</span>
              <h2 style={styles.chatSectionTitle}>
                Let's find your next home.
              </h2>
              <p style={styles.chatSectionDescription}>
  Ask questions, compare options, and explore properties
  with the NestVantage Assistant.
</p>

{bookingProject && (
  <div
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 8,
      marginTop: 14,
      padding: '9px 14px',
      borderRadius: 30,
      background: colors.surface,
      color: colors.text,
      border: `1px solid ${colors.border}`,
      fontSize: 13,
      fontWeight: 600,
    }}
  >
    <Building2 size={15} />
    Enquiring about: {bookingProject}
  </div>
)}
            </div>
            <div style={styles.assistantAvailability}>
              <span style={styles.onlineDot} />
              Assistant online
            </div>
          </div>

          <section style={styles.chatCard}>
            <div style={styles.chatHeader}>
              <div style={styles.botAvatar}>
                <Bot size={23} />
              </div>
              <div>
                <h3 style={styles.chatTitle}>NestVantage Assistant</h3>
                <p style={styles.chatSubtitle}>
                  Your guide to better property decisions
                </p>
              </div>
              <span style={styles.chatStatus}>Online</span>
            </div>

            <div style={styles.messages}>
              {messages.map((item, index) => (
                <div
                  key={index}
                  style={{
                    ...styles.messageRow,
                    justifyContent:
                      item.sender === 'BUYER' ? 'flex-end' : 'flex-start',
                  }}
                >
                  {item.sender !== 'BUYER' && (
                    <div style={styles.messageAvatar}>
                      <Bot size={16} />
                    </div>
                  )}

                  <div
                    style={{
                      ...styles.bubble,
                      ...(item.sender === 'BUYER'
                        ? styles.buyerBubble
                        : styles.aiBubble),
                    }}
                  >
                    {item.message}
                  </div>

                  {item.sender === 'BUYER' && (
                    <div style={styles.userAvatar}>
                      <User size={16} />
                    </div>
                  )}
                </div>
              ))}

              {loading && (
                <div style={styles.messageRow}>
                  <div style={styles.messageAvatar}>
                    <Bot size={16} />
                  </div>
                  <div style={styles.typing}>
                    <Loader2 size={14} className="spin" />
                    NestVantage Assistant is typing...
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            <div style={styles.quickQuestions}>
              <p style={styles.quickQuestionTitle}>Not sure where to start?</p>
              <div style={styles.quickQuestionList}>
                {quickQuestions[language].map((question) => (
                  <button
                    key={question}
                    type="button"
                    style={styles.quickChip}
                    disabled={loading || !accessToken}
                    onClick={() => handleQuickQuestion(question)}
                  >
                    {question}
                  </button>
                ))}
              </div>
            </div>

            {error && <div style={styles.error}>{error}</div>}

            <form onSubmit={sendMessage} style={styles.chatForm}>
              <input
                style={styles.chatInput}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Ask about our properties..."
                disabled={loading || !accessToken}
                maxLength={2000}
              />
              <button
                type="submit"
                style={{
                  ...styles.sendButton,
                  opacity:
                    loading || !message.trim() || !accessToken ? 0.55 : 1,
                }}
                disabled={loading || !message.trim() || !accessToken}
                aria-label="Send message"
              >
                {loading ? (
                  <Loader2 size={19} className="spin" />
                ) : (
                  <Send size={19} />
                )}
              </button>
            </form>

            <p style={styles.chatFooter}>
              <Building2 size={14} />
              Ask about projects, property options and site visits.
            </p>
          </section>

          <div style={styles.bookingPrompt}>
            <div style={styles.bookingPromptIcon}>
              <CalendarDays size={23} />
            </div>
            <div style={styles.bookingPromptText}>
              <h3 style={styles.bookingPromptTitle}>
                Ready to experience your future home?</h3>
              <p style={styles.bookingPromptTitleOne}>
                Schedule a visit and explore the property in person.
              </p>
            </div>
            <button
              type="button"
              style={styles.bookingPromptButton}
              onClick={() => openBooking()}
            >
              Schedule a visit
              <ArrowRight size={16} />
            </button>
          </div>
        </section>

        <section
  className="buyer-chat-trust-grid"
  style={styles.trustSection}
>

  {/* Personalised assistance */}
  <button
    type="button"
    className="buyer-trust-card"
    style={styles.trustItem}
    onClick={() => {
      document.getElementById('property-assistant')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }}
  >
    <div className="buyer-trust-icon" style={styles.trustIcon}>
      <MessageCircle size={22} />
    </div>

    <div style={styles.trustText}>
      <strong style={styles.trustStrong}>
        Personalised assistance
      </strong>
      <span style={styles.trustSpan}>
        Get help exploring your property options.
      </span>
    </div>

    <span className="buyer-trust-action">
      Chat with our AI <ArrowRight size={15} />
    </span>
  </button>

  {/* Convenient site visits */}
  <button
    type="button"
    className="buyer-trust-card"
    style={styles.trustItem}
    onClick={() => openBooking()}
  >
    <div className="buyer-trust-icon" style={styles.trustIcon}>
      <CalendarDays size={22} />
    </div>

    <div style={styles.trustText}>
      <strong style={styles.trustStrong}>
        Convenient site visits
      </strong>
      <span style={styles.trustSpan}>
        Choose from available visit time slots.
      </span>
    </div>

    <span className="buyer-trust-action">
      Schedule a visit <ArrowRight size={15} />
    </span>
  </button>

  {/* Sales team support */}
  <button
    type="button"
    className="buyer-trust-card"
    style={styles.trustItem}
    onClick={() => {
      if (buyerName.trim() && phone.trim()) {
        requestHandoff();
      } else {
        document.getElementById('property-assistant')?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      }
    }}
  >
    <div className="buyer-trust-icon" style={styles.trustIcon}>
      <Phone size={22} />
    </div>

    <div style={styles.trustText}>
      <strong style={styles.trustStrong}>
        Sales team support
      </strong>
      <span style={styles.trustSpan}>
        Request a callback when you need assistance.
      </span>
    </div>

    <span className="buyer-trust-action">
      Talk to our team <ArrowRight size={15} />
    </span>
  </button>

</section>
      </main>

      <footer style={styles.footer}>
        NestVantage · Company A · Ahmedabad
      </footer>

      {bookingOpen && (
        <div
          style={styles.modalOverlay}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeBooking();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="booking-modal-title"
            style={styles.bookingModal}
          >
            <div style={styles.modalHeader}>
                  <div style={styles.bookingHeading}>
                    <div style={styles.bookingIcon}>
                      <CalendarDays size={23} />
                    </div>

                    <div>
                      <span style={styles.bookingEyebrow}>
                        YOUR PROPERTY EXPERIENCE
                      </span>

                      <h2 id="booking-modal-title" style={styles.panelTitle}>
                        Schedule a Site Visit
                      </h2>

                      <p style={styles.bookingSubtitle}>
                        Choose your preferred property, date and time.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={closeBooking}
                    disabled={bookingLoading}
                    style={styles.modalClose}
                    aria-label="Close booking"
                  >
                    <X size={20} />
                  </button>
                </div>

                            <div style={styles.modalBody}>
                              {bookingComplete ? (
                                <div style={styles.bookingSuccess}>
                  <div style={styles.successIconWrap}>
                    <CheckCircle2 size={38} />
                  </div>

                  <span style={styles.successEyebrow}>
                    BOOKING CONFIRMED
                  </span>

                  <h3 style={styles.successTitle}>
                    Your visit is booked!
                  </h3>

                  <p style={styles.successDescription}>
                    Your site visit has been successfully scheduled.
                    We look forward to welcoming you.
                  </p>

                  <div style={styles.bookingSummary}>
                    <div>
                      <span style={styles.summaryLabel}>Booking reference</span>
                      <strong>{bookingComplete.visitCode}</strong>
                    </div>
                    <div>
                      <span style={styles.summaryLabel}>Buyer</span>
                      <strong>{bookingComplete.buyerName}</strong>
                    </div>
                    <div>
                      <span style={styles.summaryLabel}>Project</span>
                      <strong>{bookingComplete.projectName}</strong>
                    </div>
                    <div>
                      <span style={styles.summaryLabel}>Date</span>
                      <strong>{bookingComplete.visitDate}</strong>
                    </div>
                    <div>
                      <span style={styles.summaryLabel}>Time</span>
                      <strong>{bookingComplete.visitTime}</strong>
                    </div>
                  </div>

                  {bookingComplete.locationUrl && (
                    <a
                      href={bookingComplete.locationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={styles.successMapLink}
                    >
                      <MapPin size={17} />
                      View project on Google Maps
                      <ArrowRight size={15} />
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      resetBooking();
                      setBookingOpen(false);
                    }}
                    style={styles.primaryBookingButton}
                  >
                    Done
                  </button>

                  <button
                    type="button"
                    onClick={resetBooking}
                    style={styles.secondaryButton}
                  >
                    Book Another Visit
                  </button>
                </div>
              ) : (
                <>
                  <div style={styles.stepBlock}>
                    <div style={styles.stepHeading}>
                      <span style={styles.stepNumber}>1</span>
                      <h3 style={styles.stepTitle}>Select your property</h3>
                    </div>

                    <label style={styles.bookingLabel}>Choose project</label>
                    <select
                      value={bookingProject}
                      onChange={(e) => {
                        setBookingProject(e.target.value);
                        setAvailableSlots([]);
                        setSelectedSlot('');
                        setBookingConfirmation(false);
                        setBookingError('');
                      }}
                      style={styles.bookingInput}
                    >
                      <option value="Project 1">Project 1</option>
                      <option value="Project 2">Project 2</option>
                    </select>

                    <div style={styles.projectNote}>
                      <Building2 size={15} />
                      Residential apartments · 2 &amp; 3 BHK · Ahmedabad
                    </div>

                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${bookingProject}, Ahmedabad`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={styles.locationLink}
                    >
                      <MapPin size={15} />
                      View project location
                    </a>
                  </div>

                  <div style={styles.stepBlock}>
                    <div style={styles.stepHeading}>
                      <span style={styles.stepNumber}>2</span>
                      <h3 style={styles.stepTitle}>Choose your visit date and time</h3>
                    </div>

                    <label style={styles.bookingLabel}>
                      Preferred visit date
                    </label>
                   <input
                          type="date"
                          className={darkMode ? 'buyer-date-dark' : 'buyer-date-light'}
                          value={bookingDate}
                          min={getLocalDate()}
                          onChange={(e) => {
                            setBookingDate(e.target.value);
                            setAvailableSlots([]);
                            setSelectedSlot('');
                            setBookingConfirmation(false);
                            setBookingError('');
                          }}
                          style={styles.bookingInput}
                        />

                    {bookingDate && (
                      <div style={styles.availabilityArea}>
                        <div style={styles.availabilityHeading}>
                          <Clock size={16} />
                          Available time slots
                        </div>

                        {slotsLoading ? (
                          <div style={styles.loadingSlots}>
                            <Loader2 size={18} className="spin" />
                            Checking available times...
                          </div>
                        ) : availableSlots.length > 0 ? (
                          <div style={styles.slotGrid}>
                            {availableSlots.map((slot) => (
                              <button
                                key={slot.slotTime}
                                type="button"
                                onClick={() => {
                                  setSelectedSlot(slot.slotTime);
                                  setBookingConfirmation(false);
                                  setBookingError('');
                                }}
                                style={{
                                  ...styles.slotButton,
                                  ...(selectedSlot === slot.slotTime
                                    ? styles.selectedSlot
                                    : {}),
                                }}
                              >
                                {slot.slotTime}
                                {selectedSlot === slot.slotTime && (
                                  <CheckCircle2 size={15} />
                                )}
                              </button>
                            ))}
                          </div>
                        ) : (
                          !bookingError && (
                            <p style={styles.noSlots}>
                              No available slots for this date.
                            </p>
                          )
                        )}
                      </div>
                    )}
                  </div>

                  <div style={styles.stepBlock}>
                    <div style={styles.stepHeading}>
                      <span style={styles.stepNumber}>3</span>
                      <h3 style={styles.stepTitle}>Your contact and property details</h3>
                    </div>

                    <label style={styles.bookingLabel}>Full name *</label>
                    <input
                      value={buyerName}
                      onChange={(e) => setBuyerName(e.target.value)}
                      placeholder="Enter your full name"
                      maxLength={100}
                      style={styles.bookingInput}
                    />

                    <label style={styles.bookingLabel}>
                      10-digit phone number *
                    </label>
                    <input
                      value={phone}
                      onChange={(e) =>
                        setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))
                      }
                      placeholder="Enter your phone number"
                      inputMode="numeric"
                      maxLength={10}
                      style={styles.bookingInput}
                    />

                    <label style={styles.bookingLabel}>Your budget</label>
                    <select
                      value={budget}
                      onChange={(e) => setBudget(e.target.value)}
                      style={styles.bookingInput}
                    >
                      <option value="">Select your budget</option>
                      <option value="₹65–80 lakh">₹65–80 lakh</option>
                      <option value="₹80 lakh–1 crore">₹80 lakh–1 crore</option>
                      <option value="₹1–1.2 crore">₹1–1.2 crore</option>
                      <option value="Flexible">Flexible</option>
                    </select>

                    <label style={styles.bookingLabel}>
                      Property requirements
                    </label>
                    <textarea
                      value={requirements}
                      onChange={(e) => setRequirements(e.target.value)}
                      placeholder="Example: 3 BHK, preferred floor, family requirements..."
                      rows={3}
                      maxLength={1000}
                      style={styles.bookingTextarea}
                    />

                    <p style={styles.requiredNote}>
                      * Name and phone number are required for booking.
                    </p>
                  </div>

                  {bookingError && (
                    <div style={styles.bookingError}>{bookingError}</div>
                  )}

                  {selectedSlot && (
                    <div style={styles.selectedSlotInfo}>
                      <CheckCircle2 size={17} />
                      Selected: {bookingProject} · {bookingDate} · {selectedSlot}
                    </div>
                  )}

                  {!bookingConfirmation && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!bookingDate || !selectedSlot) {
                          setBookingError(
                            'Please select your project, visit date and available time slot.'
                          );
                          return;
                        }

                        if (!buyerName.trim()) {
                          setBookingError('Please enter your name.');
                          return;
                        }

                        if (!/^[0-9]{10}$/.test(phone.trim())) {
                          setBookingError(
                            'Please enter a valid 10-digit phone number.'
                          );
                          return;
                        }

                        setBookingError('');
                        setBookingConfirmation(true);
                      }}
                      disabled={!canReviewBooking || slotsLoading}
                      style={{
                        ...styles.primaryBookingButton,
                        opacity:
                          !canReviewBooking || slotsLoading ? 0.5 : 1,
                        cursor:
                          !canReviewBooking || slotsLoading
                            ? 'not-allowed'
                            : 'pointer',
                      }}
                    >
                      Review Booking
                    </button>
                  )}

                  {bookingConfirmation && (
                      <div style={styles.confirmationPanel}>
                        <div style={styles.stepHeading}>
                          <span style={styles.stepNumber}>4</span>
                          <div>
                            <h3 style={styles.stepTitle}>Review your booking</h3>
                            <p style={styles.reviewSubtitle}>
                              Please verify your details before confirming.
                            </p>
                          </div>
                        </div>

                        <div style={styles.confirmationDetails}>
                          <div style={styles.reviewRow}>
                            <span>Name</span>
                            <strong>{buyerName}</strong>
                          </div>
                          <div style={styles.reviewRow}>
                            <span>Phone</span>
                            <strong>{phone}</strong>
                          </div>
                          <div style={styles.reviewRow}>
                            <span>Project</span>
                            <strong>{bookingProject}</strong>
                          </div>
                          <div style={styles.reviewRow}>
                            <span>Date</span>
                            <strong>{bookingDate}</strong>
                          </div>
                          <div style={styles.reviewRow}>
                            <span>Time</span>
                            <strong>{selectedSlot}</strong>
                          </div>
                          <div style={styles.reviewRow}>
                            <span>Budget</span>
                            <strong>{budget || 'Not specified'}</strong>
                          </div>
                          <div style={styles.reviewRow}>
                            <span>Requirements</span>
                            <strong>{requirements || 'Not specified'}</strong>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={confirmSiteVisit}
                          disabled={bookingLoading}
                          style={{
                            ...styles.primaryBookingButton,
                            opacity: bookingLoading ? 0.65 : 1,
                          }}
                        >
                          {bookingLoading ? 'Confirming your visit...' : 'Confirm Site Visit'}
                        </button>

                        <button
                          type="button"
                          onClick={() => setBookingConfirmation(false)}
                          disabled={bookingLoading}
                          style={styles.secondaryButton}
                        >
                          Edit Details
                        </button>
                      </div>
                    )}
                  <div style={styles.callbackOption}>
                    <Phone size={15} />
                    <span>Prefer to speak with our team?</span>
                    <button
                      type="button"
                      onClick={requestHandoff}
                      disabled={
                        handoffLoading ||
                        handoffComplete ||
                        !buyerName.trim() ||
                        !/^[0-9]{10}$/.test(phone.trim())
                      }
                      style={styles.callbackLink}
                    >
                      {handoffLoading
                        ? 'Requesting...'
                        : handoffComplete
                          ? 'Callback requested'
                          : 'Request a callback'}
                    </button>
                  </div>
                </>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

function createStyles(colors) {
  return {
    page: {
      minHeight: '100vh',
      background: colors.page,
      color: colors.canvasText,
      fontFamily: 'Inter, Arial, sans-serif',
      transition: 'background 0.25s ease, color 0.25s ease',
    },
    loadingPage: {
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 12,
      background: colors.page,
      color: colors.canvasText,
    },
    header: {
      background: colors.surface,
      borderBottom: `1px solid ${colors.border}`,
      padding: '16px 5%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: 12,
       position: 'sticky',
      top: 0,
      zIndex: 1000,
    },
    brand: { display: 'flex', alignItems: 'center', gap: 12 },
    logo: {
      width: 46,
      height: 46,
      borderRadius: 12,
      background: colors.accent,
      color: colors.cream,
      display: 'grid',
      placeItems: 'center',
    },
    brandName: {
      margin: 0,
      fontSize: 21,
      fontWeight: 750,
      color: colors.text,
    },
    tagline: { margin: '4px 0 0', fontSize: 12, color: colors.muted },
    headerActions: {
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      flexWrap: 'wrap',
    },
    headerSelect: {
      padding: '9px 12px',
      border: `1px solid ${colors.fieldBorder}`,
      borderRadius: 8,
      background: colors.fieldBg,
      color: colors.fieldText,
      fontSize: 12,
      cursor: 'pointer',
    },
    themeButton: {
      display: 'flex',
      alignItems: 'center',
      gap: 7,
      padding: '9px 12px',
      border: `1px solid ${colors.fieldBorder}`,
      borderRadius: 8,
      background: colors.secondary,
      color: colors.text,
      fontSize: 12,
      fontWeight: 600,
      cursor: 'pointer',
    },
    online: {
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      color: colors.muted,
      fontSize: 13,
    },
    onlineDot: {
      width: 8,
      height: 8,
      borderRadius: '50%',
      background: '#62C58A',
      flexShrink: 0,
    },
    main: {
      width: '100%',
      maxWidth: 1440,
      boxSizing: 'border-box',
      margin: '0 auto',
      padding: '32px 5%',
    },
    intro: { marginBottom: 38, padding: '18px 0 8px' },
    eyebrow: {
      fontSize: 11,
      fontWeight: 750,
      letterSpacing: 1.5,
      color: colors.accent,
    },
    introTitle: {
      color: colors.canvasText,
      margin: '12px 0',
      fontSize: 'clamp(30px, 4vw, 46px)',
      fontWeight: 800,
      letterSpacing: '-1.2px',
      lineHeight: 1.15,
    },
    introDescription: {
      color: colors.canvasText,
      opacity: 0.78,
      fontSize: 14,
      lineHeight: 1.8,
      maxWidth: 680,
      margin: 0,
    },
    heroActions: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: 11,
      marginTop: 22,
    },
    heroButton: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 9,
      padding: '12px 17px',
      border: 0,
      borderRadius: 9,
      background: colors.accent,
      color: colors.cream,
      fontSize: 13,
      fontWeight: 700,
      cursor: 'pointer',
    },
    heroSecondaryButton: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 9,
      padding: '12px 17px',
      border: `1px solid ${colors.border}`,
      borderRadius: 9,
      background: colors.surface,
      color: colors.text,
      fontSize: 13,
      fontWeight: 700,
      cursor: 'pointer',
    },
    projectSection: { marginBottom: 48 },
    projectSectionHeading: { marginBottom: 20 },
    projectSectionTitle: {
      margin: '9px 0',
      color: colors.canvasText,
      fontSize: 26,
      fontWeight: 800,
      letterSpacing: '-0.5px',
    },
    projectSectionDescription: {
      margin: 0,
      maxWidth: 650,
      color: colors.canvasText,
      opacity: 0.75,
      fontSize: 13,
      lineHeight: 1.7,
    },
    projectGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
      gap: 22,
    },
    projectCard: {
      overflow: 'hidden',
      background: colors.surface,
      border: `1px solid ${colors.border}`,
      borderRadius: 15,
      color: colors.text,
      boxShadow: '0 8px 25px rgba(0,0,0,0.10)',
      minWidth: 0,
    },
    projectVisualOne: {
      height: 205,
      position: 'relative',
      overflow: 'hidden',
      background: 'linear-gradient(135deg, #B98565, #E2B995 55%, #70503E)',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'flex-end',
    },
    projectVisualTwo: {
      height: 205,
      position: 'relative',
      overflow: 'hidden',
      background: 'linear-gradient(135deg, #637B78, #A9B9A5 55%, #D4B99A)',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'flex-end',
    },
    projectVisualSky: {
      position: 'absolute',
      inset: 0,
      background: 'linear-gradient(180deg, rgba(255,255,255,0.12), transparent)',
    },
    projectBuilding: {
      position: 'relative',
      zIndex: 1,
      width: '47%',
      height: 155,
      background: 'linear-gradient(90deg, #E6D4B9, #F3E6D2 45%, #C8AD8D)',
      border: '4px solid rgba(73,53,43,0.45)',
      borderBottom: 0,
      boxShadow: '8px 0 18px rgba(0,0,0,0.18)',
    },
    buildingRoof: {
      height: 13,
      background: '#49352B',
      margin: '-8px -7px 9px',
      borderRadius: '3px 3px 0 0',
    },
    buildingWindows: {
      display: 'grid',
      gridTemplateColumns: 'repeat(3, 1fr)',
      gap: 9,
      padding: '7px 12px',
    },
    buildingWindow: {
      display: 'block',
      height: 18,
      background: '#637B78',
      border: '2px solid #49352B',
      borderRadius: 2,
    },
    projectLandscape: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      height: 24,
      background: 'linear-gradient(90deg, #52654A, #81916B, #52654A)',
      zIndex: 2,
    },
    projectVisualLabel: {
      position: 'absolute',
      top: 14,
      left: 14,
      zIndex: 3,
      padding: '7px 10px',
      borderRadius: 20,
      background: 'rgba(33,30,27,0.76)',
      color: '#F6F0E5',
      fontSize: 9,
      fontWeight: 750,
      letterSpacing: 1.1,
    },
    projectCardContent: { padding: 20 },
    projectCardTop: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 10,
    },
    projectName: { margin: 0, fontSize: 19, color: colors.text },
    projectAvailable: {
      padding: '6px 9px',
      borderRadius: 20,
      background: colors.successBg,
      color: colors.successText,
      fontSize: 10,
      fontWeight: 700,
    },
    projectLocation: {
      display: 'flex',
      alignItems: 'center',
      gap: 6,
      color: colors.muted,
      fontSize: 12,
      margin: '10px 0',
    },
    projectConfiguration: {
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      color: colors.text,
      background: colors.secondary,
      borderRadius: 8,
      padding: '10px 12px',
      fontSize: 12,
      fontWeight: 650,
    },
    projectDescription: {
      color: colors.muted,
      fontSize: 12,
      lineHeight: 1.7,
      minHeight: 40,
      margin: '13px 0',
    },
    projectPrice: {
      display: 'flex',
      flexDirection: 'column',
      gap: 5,
      padding: 13,
      borderRadius: 9,
      background: colors.secondary,
      marginBottom: 15,
    },
    projectPriceLabel: { fontSize: 10, color: colors.muted },
    projectPriceValue: {
      fontSize: 19,
      fontWeight: 800,
      color: colors.text,
    },
    projectPriceNote: {
      fontSize: 10,
      lineHeight: 1.5,
      color: colors.muted,
    },
    projectBookButton: {
      width: '100%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 9,
      padding: '13px 15px',
      border: 0,
      borderRadius: 9,
      background: colors.accent,
      color: colors.cream,
      fontSize: 12,
      fontWeight: 750,
      cursor: 'pointer',
    },
    chatSection: { marginBottom: 40, scrollMarginTop: 20 },
    chatSectionHeading: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'flex-end',
      gap: 15,
      flexWrap: 'wrap',
      marginBottom: 18,
    },
    chatSectionTitle: {
      margin: '8px 0',
      fontSize: 27,
      fontWeight: 800,
      color: colors.canvasText,
    },
    chatSectionDescription: {
      margin: 0,
      color: colors.canvasText,
      opacity: 0.75,
      fontSize: 13,
      lineHeight: 1.7,
    },
    assistantAvailability: {
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      color: colors.canvasText,
      fontSize: 12,
      paddingBottom: 5,
    },
    chatCard: {
      background: colors.surface,
      border: `1px solid ${colors.border}`,
      borderRadius: 16,
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column',
      minHeight: 650,
      minWidth: 0,
      color: colors.text,
      boxShadow: '0 12px 32px rgba(0,0,0,0.09)',
    },
    chatHeader: {
  display: 'flex',
  alignItems: 'center',
  gap: 14,
  padding: '20px 24px',
  borderBottom: `1px solid ${colors.border}`,
  background: colors.surface,
},

botAvatar: {
  width: 48,
  height: 48,
  borderRadius: 15,
  background: colors.accent,
  color: colors.cream,
  display: 'grid',
  placeItems: 'center',
  flexShrink: 0,
  boxShadow: '0 4px 12px rgba(0,0,0,0.18)',
},

chatTitle: {
  margin: 0,
  fontSize: 16,
  fontWeight: 700,
  color: colors.text,
  letterSpacing: '-0.3px',
},

chatSubtitle: {
  margin: '5px 0 0',
  fontSize: 12,
  color: colors.muted,
  lineHeight: 1.5,
},

chatStatus: {
  marginLeft: 'auto',
  fontSize: 11,
  fontWeight: 700,
  color: colors.statusText,
  background: colors.statusBg,
  padding: '7px 12px',
  borderRadius: 20,
  border: `1px solid ${colors.border}`,
  whiteSpace: 'nowrap',
},
    messages: {
      flex: 1,
      padding: '25px clamp(15px, 5%, 65px)',
      minHeight: 420,
      maxHeight: 580,
      overflowY: 'auto',
      display: 'flex',
      flexDirection: 'column',
      gap: 18,
      background: colors.page,
    },
    messageRow: {
  display: 'flex',
  alignItems: 'flex-end',
  gap: 10,
},

messageAvatar: {
  width: 32,
  height: 32,
  borderRadius: 11,
  background: colors.accent,
  color: colors.cream,
  display: 'grid',
  placeItems: 'center',
  flexShrink: 0,
},
    userAvatar: {
      width: 30,
      height: 30,
      borderRadius: 9,
      background: colors.secondary,
      color: colors.text,
      display: 'grid',
      placeItems: 'center',
      flexShrink: 0,
    },
    bubble: {
  maxWidth: '78%',
  padding: '14px 17px',
  borderRadius: 16,
  fontSize: 13,
  lineHeight: 1.75,
  whiteSpace: 'pre-wrap',
  overflowWrap: 'anywhere',
  boxShadow: '0 3px 10px rgba(0,0,0,0.08)',
},

aiBubble: {
  background: colors.secondary,
  color: colors.text,
  border: `1px solid ${colors.border}`,
  borderBottomLeftRadius: 4,
},

buyerBubble: {
  background: colors.accent,
  color: '#FFFFFF',
  border: '1px solid transparent',
  borderBottomRightRadius: 4,
},
    typing: {
  display: 'flex',
  alignItems: 'center',
  gap: 9,
  background: colors.secondary,
  padding: '13px 17px',
  borderRadius: 14,
  borderBottomLeftRadius: 4,
  border: `1px solid ${colors.border}`,
  fontSize: 12,
  color: colors.text,
  boxShadow: '0 3px 10px rgba(0,0,0,0.08)',
},
    quickQuestions: {
  padding: '18px 24px',
  borderTop: `1px solid ${colors.border}`,
  background: colors.surface,
},

quickQuestionTitle: {
  margin: '0 0 12px',
  fontSize: 12,
  fontWeight: 700,
  color: colors.muted,
  letterSpacing: '0.2px',
},

quickQuestionList: {
  display: 'flex',
  flexWrap: 'wrap',
  gap: 9,
},

quickChip: {
  padding: '9px 15px',
  border: `1px solid ${colors.border}`,
  borderRadius: 22,
  background: colors.secondary,
  color: colors.text,
  fontSize: 11,
  fontWeight: 600,
  cursor: 'pointer',
  transition: 'all 0.2s ease',
  lineHeight: 1.4,
},
    error: {
      color: colors.errorText,
      background: colors.errorBg,
      fontSize: 12,
      padding: '10px 14px',
      margin: '0 22px 10px',
      borderRadius: 8,
      border: `1px solid ${colors.errorBorder}`,
    },
    chatForm: {
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  padding: '18px 24px',
  borderTop: `1px solid ${colors.border}`,
  background: colors.surface,
},

chatInput: {
  flex: 1,
  minWidth: 0,
  height: 48,
  boxSizing: 'border-box',
  border: `1px solid ${colors.fieldBorder}`,
  borderRadius: 13,
  padding: '0 17px',
  fontSize: 13,
  outline: 'none',
  background: colors.fieldBg,
  color: colors.fieldText,
  transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
},

sendButton: {
  width: 48,
  height: 48,
  border: 0,
  borderRadius: 13,
  background: colors.accent,
  color: '#FFFFFF',
  display: 'grid',
  placeItems: 'center',
  cursor: 'pointer',
  flexShrink: 0,
  transition: 'background 0.2s ease, transform 0.2s ease',
  boxShadow: '0 4px 12px rgba(198,93,50,0.22)',
},
    chatFooter: {
      display: 'flex',
      alignItems: 'center',
      gap: 7,
      padding: '0 22px 17px',
      margin: 0,
      fontSize: 11,
      color: colors.muted,
    },
    bookingPrompt: {
  display: 'flex',
  alignItems: 'center',
  gap: 17,
  marginTop: 22,
  padding: '22px 24px',
  borderRadius: 16,
  background: colors.surface,
  border: `1px solid ${colors.border}`,
  color: colors.text,
  flexWrap: 'wrap',
  boxShadow: '0 5px 18px rgba(0,0,0,0.08)',
},

bookingPromptIcon: {
  width: 50,
  height: 50,
  borderRadius: 14,
  display: 'grid',
  placeItems: 'center',
  background: colors.accent,
  color: colors.cream,
  flexShrink: 0,
},

bookingPromptText: {
  flex: 1,
  minWidth: 180,
},

bookingPromptTitle: {
  margin: 0,
  fontSize: 18,
  fontWeight: 900,
  color: colors.text,
  lineHeight: 1.4,
},
bookingPromptTitleOne: {
  margin: 0,
  fontSize: 12,
  fontWeight: 700,
  color: colors.text,
  lineHeight: 2.2,
},
bookingEyebrow: {
  display: 'block',
  marginBottom: 5,
  fontSize: 10,
  fontWeight: 800,
  letterSpacing: '1.3px',
  color: colors.accent,
},

bookingPromptButton: {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 9,
  padding: '12px 19px',
  border: 0,
  borderRadius: 10,
  background: colors.accent,
  color: '#FFFFFF',
  fontSize: 12,
  fontWeight: 700,
  cursor: 'pointer',
  transition: 'all 0.2s ease',
  boxShadow: '0 4px 12px rgba(198,93,50,0.2)',
},
    trustSection: {
  display: 'grid',
  gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
  gap: 18,
  margin: '42px 0 16px',
},

trustItem: {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: 18,
  padding: 24,
  borderRadius: 18,
  background: colors.surface,
  border: `1px solid ${colors.border}`,
  color: colors.text,
  minWidth: 0,
  minHeight: 205,
  width: '100%',
  boxSizing: 'border-box',
  textAlign: 'left',
  fontFamily: 'inherit',
  cursor: 'pointer',
  boxShadow: '0 5px 18px rgba(0,0,0,0.10)',
  transition: 'transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease',
},

trustIcon: {
  width: 48,
  height: 48,
  borderRadius: 14,
  background: colors.secondary,
  color: colors.accentHover,
  display: 'grid',
  placeItems: 'center',
  flexShrink: 0,
  transition: 'all 0.25s ease',
},
    trustText: { display: 'flex', flexDirection: 'column', gap: 5 },
    trustStrong: {
      fontSize: 16,
      fontWeight: 700,
      color: colors.text,
      lineHeight: 1.4,
    },

    trustSpan: {
      fontSize: 13,
      lineHeight: 1.7,
      color: colors.muted,
},
    footer: {
      textAlign: 'center',
      padding: 22,
      fontSize: 12,
      color: colors.canvasText,
      opacity: 0.75,
    },
    modalOverlay: {
      position: 'fixed',
      inset: 0,
      zIndex: 1000,
      background: 'rgba(0,0,0,0.68)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 16,
    },
    bookingModal: {
      width: '100%',
      maxWidth: 650,
      maxHeight: '92vh',
      display: 'flex',
      flexDirection: 'column',
      background: colors.surface,
      color: colors.text,
      border: `1px solid ${colors.border}`,
      borderRadius: 16,
      boxShadow: '0 25px 80px rgba(0,0,0,0.35)',
      overflow: 'hidden',
    },
    modalHeader: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 16,
      padding: '23px 26px',
      borderBottom: `1px solid ${colors.border}`,
      background: colors.surface,
    },
    modalClose: {
      width: 38,
      height: 38,
      display: 'grid',
      placeItems: 'center',
      border: `1px solid ${colors.border}`,
      borderRadius: 9,
      background: colors.secondary,
      color: colors.text,
      cursor: 'pointer',
      flexShrink: 0,
    },
    modalBody: {
      overflowY: 'auto',
      padding: 22,
    },
    bookingHeading: {
      display: 'flex',
      alignItems: 'center',
      gap: 16,
      minWidth: 0,
    },
    bookingIcon: {
      width: 50,
      height: 50,
      borderRadius: 15,
      display: 'grid',
      placeItems: 'center',
      background: colors.accent,
      color: colors.cream,
      flexShrink: 0,
      boxShadow: '0 4px 12px rgba(198,93,50,0.22)',
    },
    bookingEyebrow: {
      display: 'block',
      marginBottom: 5,
      fontSize: 10,
      fontWeight: 800,
      letterSpacing: '1.3px',
      color: colors.accent,
    },
    panelTitle: {
      margin: 0,
      fontSize: 21,
      fontWeight: 750,
      color: colors.text,
      lineHeight: 1.3,
    },
    bookingSubtitle: {
      margin: '6px 0 0',
      color: colors.muted,
      fontSize: 13,
      lineHeight: 1.6,
    },
    stepBlock: {
      padding: 22,
      marginBottom: 18,
      borderRadius: 16,
      background: colors.secondary,
      border: `1px solid ${colors.border}`,
    },
    stepHeading: {
      display: 'flex',
      alignItems: 'center',
      gap: 13,
      marginBottom: 22,
    },
    stepNumber: {
      width: 36,
      height: 36,
      minWidth: 36,
      borderRadius: 12,
      display: 'grid',
      placeItems: 'center',
      background: colors.accent,
      color: '#FFFFFF',
      fontSize: 15,
      fontWeight: 800,
      boxShadow: '0 3px 10px rgba(198,93,50,0.22)',
    },
    stepTitle: {
      margin: 0,
      color: colors.text,
      fontSize: 16,
      fontWeight: 700,
      lineHeight: 1.4,
    },
    bookingLabel: {
      display: 'block',
      fontSize: 12,
      fontWeight: 650,
      color: colors.muted,
      marginBottom: 7,
      marginTop: 13,
    },

  successIconWrap: {
  width: 76,
  height: 76,
  borderRadius: 22,
  display: 'grid',
  placeItems: 'center',
  background: 'rgba(198,93,50,0.16)',
  color: colors.accentHover,
  border: `1px solid ${colors.accent}`,
  margin: '0 auto 18px',
},

successEyebrow: {
  display: 'block',
  color: colors.accentHover,
  fontSize: 11,
  fontWeight: 800,
  letterSpacing: '1.5px',
  marginBottom: 9,
},

successTitle: {
  margin: '0 0 10px',
  color: colors.text,
  fontSize: 25,
  fontWeight: 800,
  lineHeight: 1.3,
},

successDescription: {
  color: colors.muted,
  fontSize: 14,
  lineHeight: 1.7,
  maxWidth: 360,
  margin: '0 auto 24px',
},
    bookingInput: {
  display: 'block',
  width: '100%',
  boxSizing: 'border-box',
  padding: '12px 11px',
  border: `1px solid ${colors.fieldBorder}`,
  borderRadius: 9,
  background: colors.fieldBg,
  color: colors.fieldText,
  fontSize: 13,
  fontFamily: 'inherit',
},
    bookingTextarea: {
      display: 'block',
      width: '100%',
      boxSizing: 'border-box',
      padding: 12,
      border: `1px solid ${colors.fieldBorder}`,
      borderRadius: 9,
      background: colors.fieldBg,
      color: colors.fieldText,
      fontSize: 13,
      fontFamily: 'inherit',
      resize: 'vertical',
    },
    projectNote: {
      display: 'flex',
      alignItems: 'center',
      gap: 7,
      marginTop: 11,
      fontSize: 11,
      color: colors.muted,
    },
    locationLink: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: 5,
      marginTop: 11,
      color: colors.accentHover,
      fontSize: 12,
      fontWeight: 650,
      textDecoration: 'none',
    },
    availabilityArea: { marginTop: 17 },
    availabilityHeading: {
      display: 'flex',
      alignItems: 'center',
      gap: 7,
      color: colors.text,
      fontSize: 13,
      fontWeight: 700,
      marginBottom: 11,
    },
    loadingSlots: {
      display: 'flex',
      alignItems: 'center',
      gap: 9,
      padding: 13,
      background: colors.secondary,
      color: colors.text,
      borderRadius: 9,
      fontSize: 12,
    },
    slotGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
      gap: 12,
    },

    slotButton: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 9,
      minHeight: 50,
      padding: '12px 10px',
      border: `1px solid ${colors.fieldBorder}`,
      borderRadius: 12,
      background: colors.fieldBg,
      color: colors.fieldText,
      fontSize: 14,
      fontWeight: 650,
      cursor: 'pointer',
      transition: 'all 0.2s ease',
      boxShadow: '0 2px 7px rgba(0,0,0,0.06)',
    },

    selectedSlot: {
      background: colors.accent,
      color: '#FFFFFF',
      border: `2px solid ${colors.accentHover}`,
      boxShadow: '0 4px 12px rgba(198,93,50,0.25)',
    },
    noSlots: {
      padding: 12,
      borderRadius: 8,
      background: colors.errorBg,
      color: colors.errorText,
      fontSize: 12,
    },
    requiredNote: { margin: '10px 0 0', fontSize: 11, color: colors.muted },
    selectedSlotInfo: {
      display: 'flex',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 7,
      marginTop: 15,
      padding: 11,
      borderRadius: 8,
      background: colors.successBg,
      color: colors.successText,
      fontSize: 12,
    },
    confirmationPanel: {
  padding: 23,
  borderRadius: 16,
  background: colors.secondary,
  border: `1px solid ${colors.border}`,
  marginTop: 18,
},

reviewSubtitle: {
  margin: '5px 0 0',
  color: colors.muted,
  fontSize: 13,
  lineHeight: 1.5,
},

reviewRow: {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'flex-start',
  gap: 15,
  padding: '13px 0',
  borderBottom: `1px solid ${colors.border}`,
  fontSize: 13,
  lineHeight: 1.5,
},
    primaryBookingButton: {
      width: '100%',
      padding: '13px 14px',
      marginTop: 17,
      border: 0,
      borderRadius: 9,
      background: colors.accent,
      color: colors.cream,
      fontSize: 13,
      fontWeight: 700,
      cursor: 'pointer',
    },
    secondaryButton: {
      width: '100%',
      padding: '11px 14px',
      marginTop: 9,
      border: `1px solid ${colors.fieldBorder}`,
      borderRadius: 9,
      background: colors.secondary,
      color: colors.text,
      fontSize: 12,
      fontWeight: 650,
      cursor: 'pointer',
    },
    confirmationPanel: {
      marginTop: 18,
      padding: 15,
      border: `1px solid ${colors.border}`,
      borderRadius: 10,
      background: colors.secondary,
      color: colors.text,
    },
    confirmationDetails: {
      display: 'grid',
      gap: 9,
      fontSize: 12,
      color: colors.text,
    },
    bookingError: {
      marginTop: 12,
      padding: 11,
      borderRadius: 8,
      background: colors.errorBg,
      color: colors.errorText,
      border: `1px solid ${colors.errorBorder}`,
      fontSize: 12,
      lineHeight: 1.5,
    },
    callbackOption: {
      display: 'flex',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 6,
      marginTop: 20,
      paddingTop: 15,
      borderTop: `1px solid ${colors.border}`,
      color: colors.muted,
      fontSize: 11,
    },
    callbackLink: {
      border: 0,
      padding: 0,
      background: 'transparent',
      color: colors.accentHover,
      fontSize: 11,
      fontWeight: 700,
      cursor: 'pointer',
      textDecoration: 'underline',
    },
    bookingSuccess: {
  textAlign: 'center',
  padding: '30px 24px',
  background: colors.surface,
  color: colors.text,
  borderRadius: 16,
},
    successDescription: {
      margin: '8px 0 15px',
      fontSize: 12,
      color: colors.successText,
    },
    bookingSummary: {
      display: 'grid',
      gap: 11,
      textAlign: 'left',
      padding: 13,
      borderRadius: 9,
      background: colors.fieldBg,
      color: colors.fieldText,
    },
    summaryLabel: {
      display: 'block',
      marginBottom: 4,
      fontSize: 11,
      color: colors.summaryMuted,
    },
    successMapLink: {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      marginTop: 14,
      color: colors.accentHover,
      fontSize: 12,
      fontWeight: 650,
      textDecoration: 'none',
    },
  };
}
