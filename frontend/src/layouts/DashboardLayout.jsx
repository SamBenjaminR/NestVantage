
import { useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import {
  X,
  Menu,
  Building2,
  BellRing,
  Phone,
  MapPin,
  CalendarClock,
} from 'lucide-react'

import Sidebar from '../components/Sidebar'
import { connectHandoffSocket } from '../services/handoffSocket'

function DashboardLayout() {
  const [notification, setNotification] = useState(null)
  const [notifications, setNotifications] = useState([])
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  useEffect(() => {
    const disconnect = connectHandoffSocket((newNotification) => {
      setNotification(newNotification)
      setNotifications((previous) =>
        [newNotification, ...previous].slice(0, 20)
      )
    })

    return () => disconnect()
  }, [])

  const isSiteVisitReminder =
    notification?.type === 'SITE_VISIT_REMINDER'

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false)
  }

  return (
    <div className="min-h-screen bg-[var(--app-bg)] text-[var(--text-on-canvas)] transition-colors duration-200 md:flex">
      <Sidebar
        isMobileOpen={isMobileMenuOpen}
        onClose={closeMobileMenu}
      />

      <div className="min-w-0 flex-1">
        {/* Mobile top navigation */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[var(--border-color)] bg-[var(--surface)] px-4 py-3 shadow-sm transition-colors duration-200 md:hidden">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={isMobileMenuOpen}
              className="shrink-0 rounded-lg p-2 text-[var(--text-primary)] transition hover:bg-[var(--surface-elevated)] hover:text-white"
            >
              <Menu size={23} />
            </button>

            <div className="flex min-w-0 items-center gap-2">
              <div className="shrink-0 rounded-lg bg-[var(--accent)] p-2 text-white">
                <Building2 size={19} />
              </div>

              <div className="min-w-0">
                <p className="truncate text-base font-bold text-[var(--text-primary)]">
                  NestVantage
                </p>
                <p className="truncate text-[10px] text-[var(--text-secondary)]">
                  Real Estate Intelligence
                </p>
              </div>
            </div>
          </div>

          <span className="shrink-0 text-xs font-medium text-[var(--text-secondary)]">
            Company A
          </span>
        </header>

        <Outlet context={{ notifications }} />
      </div>

      {/* Real-time notification */}
      {notification && (
        <div className="fixed left-3 right-3 top-16 z-[70] w-auto rounded-xl border border-[var(--border-color)] bg-[var(--surface)] p-4 text-[var(--text-primary)] shadow-2xl transition-colors duration-200 sm:left-auto sm:right-6 sm:top-6 sm:w-full sm:max-w-md sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
              {isSiteVisitReminder ? (
                <CalendarClock
                  className="shrink-0 text-[var(--accent)]"
                  size={22}
                />
              ) : (
                <BellRing
                  className="shrink-0 text-[var(--accent)]"
                  size={22}
                />
              )}

              <h3 className="text-sm font-semibold text-[var(--text-primary)] sm:text-base">
                {isSiteVisitReminder
                  ? `${notification.reminderType} Site Visit Reminder`
                  : 'New Human Handoff Request'}
              </h3>
            </div>

            <button
              type="button"
              onClick={() => setNotification(null)}
              className="shrink-0 rounded-lg p-1 text-[var(--text-secondary)] transition hover:bg-[var(--surface-elevated)] hover:text-white"
              aria-label="Dismiss notification"
            >
              <X size={20} />
            </button>
          </div>

          {isSiteVisitReminder ? (
            <div className="mt-4 space-y-2 break-words text-sm text-[var(--text-secondary)]">
              <p>
                <strong className="text-[var(--text-primary)]">Buyer:</strong>{' '}
                {notification.buyerName}
              </p>
              <p>
                <strong className="text-[var(--text-primary)]">Project:</strong>{' '}
                {notification.projectName}
              </p>
              <p>
                <strong className="text-[var(--text-primary)]">Date:</strong>{' '}
                {notification.visitDate}
              </p>
              <p>
                <strong className="text-[var(--text-primary)]">Time:</strong>{' '}
                {notification.visitTime}
              </p>

              {notification.locationUrl && (
                <a
                  href={notification.locationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-2 font-medium text-[var(--accent)] hover:underline"
                >
                  <MapPin size={16} />
                  View location on Google Maps
                </a>
              )}
            </div>
          ) : (
            <div className="mt-4 space-y-2 break-words text-sm text-[var(--text-secondary)]">
              <p>
                <strong className="text-[var(--text-primary)]">Buyer:</strong>{' '}
                {notification.buyerName}
              </p>

              <p className="flex items-center gap-2">
                <Phone size={15} />
                {notification.phone}
              </p>

              <p>
                <strong className="text-[var(--text-primary)]">Assigned to:</strong>{' '}
                {notification.executiveName}
              </p>

              <p>
                <strong className="text-[var(--text-primary)]">Status:</strong>{' '}
                {notification.status}
              </p>

              <div className="mt-3 rounded-lg border border-[var(--border-color)] bg-[var(--app-bg)] p-3">
                <strong className="text-[var(--text-primary)]">
                  Conversation Summary
                </strong>
                <p className="mt-1 whitespace-pre-wrap break-words text-[var(--text-secondary)]">
                  {notification.summary}
                </p>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setNotification(null)}
            className="mt-4 w-full rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[var(--accent-hover)]"
          >
            Dismiss
          </button>
        </div>
      )}
    </div>
  )
}

export default DashboardLayout
