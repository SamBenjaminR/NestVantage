import { useCallback, useEffect, useState } from 'react'

import {
  CalendarDays,
  Clock,
  MapPin,
  CheckCircle2,
  XCircle,
  RefreshCw,
} from 'lucide-react'

import {
  getAllBookings,
  cancelBooking as cancelBookingApi,
  updateVisitStatus,
} from '../services/siteVisitService'

// Convert Java LocalTime into a readable 12-hour time.
function toDisplayTime(time) {
  if (!time) return ''

  const [hours, minutes] = time.split(':').map(Number)
  const period = hours >= 12 ? 'PM' : 'AM'
  const displayHours = hours % 12 || 12

  return `${displayHours}:${String(minutes).padStart(2, '0')} ${period}`
}

function mapBooking(booking) {
  return {
    id: booking.id,
    visitCode: booking.visitCode,
    name: booking.lead?.buyerName || 'Unknown buyer',
    project: booking.projectName || 'Project not specified',
    date: booking.visitDate,
    time: toDisplayTime(booking.visitTime),
    status: booking.status || 'Booked',
    locationUrl: booking.locationUrl,
  }
}

function SiteVisits() {
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [updatingId, setUpdatingId] = useState(null)
  const [error, setError] = useState('')

  // Load all site visits from the backend.
  const loadBookings = useCallback(async (showRefresh = false) => {
    if (showRefresh) {
      setRefreshing(true)
    } else {
      setLoading(true)
    }

    setError('')

    try {
      const bookingData = await getAllBookings()
      setBookings(bookingData.map(mapBooking))
    } catch (err) {
      setError(
        err.response?.data?.error ||
        'Unable to load site visits. Please check the backend.'
      )
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    loadBookings()
  }, [loadBookings])

  // Cancel a booking without deleting its history.
  async function cancelBooking(bookingId) {
    setError('')
    setUpdatingId(bookingId)

    try {
      await cancelBookingApi(bookingId)

      setBookings((previous) =>
        previous.map((booking) =>
          booking.id === bookingId
            ? { ...booking, status: 'Cancelled' }
            : booking
        )
      )
    } catch (err) {
      setError(
        err.response?.data?.error ||
        'Unable to cancel this booking. Please try again.'
      )
    } finally {
      setUpdatingId(null)
    }
  }

  // Update a visit to Completed or No Show.
  async function handleVisitStatus(bookingId, status) {
    setError('')
    setUpdatingId(bookingId)

    try {
      await updateVisitStatus(bookingId, status)

      setBookings((previous) =>
        previous.map((booking) =>
          booking.id === bookingId
            ? { ...booking, status }
            : booking
        )
      )
    } catch (err) {
      setError(
        err.response?.data?.error ||
        'Unable to update visit status. Please try again.'
      )
    } finally {
      setUpdatingId(null)
    }
  }

  const totalBookings = bookings.length
  const bookedCount = bookings.filter(
    (booking) => booking.status === 'Booked'
  ).length
  const completedCount = bookings.filter(
    (booking) => booking.status === 'Completed'
  ).length
  const noShowCount = bookings.filter(
    (booking) => booking.status === 'No Show'
  ).length
  const cancelledCount = bookings.filter(
    (booking) => booking.status === 'Cancelled'
  ).length

  const summaryCards = [
    { label: 'Total Bookings', count: totalBookings },
    { label: 'Booked', count: bookedCount },
    { label: 'Completed', count: completedCount },
    { label: 'No Show', count: noShowCount },
    { label: 'Cancelled', count: cancelledCount },
  ]

  const getStatusStyle = (status) => {
    switch (status) {
      case 'Booked':
        return 'bg-[var(--accent)] text-white'
      case 'Completed':
        return 'bg-[var(--surface-elevated)] text-[var(--text-primary)]'
      case 'No Show':
        return 'border border-[var(--accent)] text-[var(--text-primary)]'
      case 'Cancelled':
        return 'bg-[var(--table-head-bg)] text-[var(--table-head-text)]'
      default:
        return 'bg-[var(--surface-secondary)] text-[var(--text-primary)]'
    }
  }

  return (
    <main className="min-w-0 flex-1 space-y-6 bg-[var(--app-bg)] p-6 text-[var(--text-on-canvas)]">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-on-canvas)]">
            Site Visit Management
          </h1>

          <p className="mt-1 text-sm text-[var(--text-on-canvas)] opacity-70">
            View buyer bookings and manage site visit statuses.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadBookings(true)}
          disabled={refreshing || loading}
          className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-color)] bg-[var(--surface)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-elevated)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={refreshing ? 'animate-spin' : ''}
          />
          {refreshing ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-lg border border-[var(--accent)] bg-[var(--surface)] p-4 text-sm text-[var(--text-primary)]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--surface)] p-10 text-center text-sm text-[var(--text-primary)]">
          Loading site visits...
        </div>
      ) : (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
            {summaryCards.map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-[var(--border-color)] bg-[var(--surface)] p-5 text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-elevated)]"
              >
                <p className="text-sm text-[var(--text-secondary)]">
                  {item.label}
                </p>

                <p className="mt-2 text-2xl font-bold">
                  {item.count}
                </p>
              </div>
            ))}
          </div>

          {/* Site Visit Records */}
          <section className="rounded-xl border border-[var(--border-color)] bg-[var(--surface)] p-6 text-[var(--text-primary)]">

            <div className="mb-6">
              <h2 className="text-lg font-semibold">
                All Site Visits
              </h2>

              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                Buyer bookings received through the buyer booking page.
              </p>
            </div>

            {bookings.length === 0 ? (
              <div className="py-12 text-center">
                <CalendarDays
                  size={36}
                  className="mx-auto text-[var(--accent)]"
                />

                <p className="mt-3 text-sm font-medium">
                  No site visits found.
                </p>

                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Buyer bookings will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-4">

                {bookings.map((booking) => (
                  <div
                    key={booking.id}
                    className="rounded-xl border border-[var(--border-color)] bg-[var(--surface-secondary)] p-5 transition-colors hover:bg-[var(--surface-elevated)]"
                  >

                    {/* Buyer and Project */}
                    <div className="flex flex-wrap items-start justify-between gap-3">

                      <div>
                        <h3 className="font-semibold">
                          {booking.name}
                        </h3>

                        <p className="mt-1 text-sm text-[var(--text-secondary)]">
                          {booking.project}
                        </p>
                      </div>

                      {/* Status */}
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${getStatusStyle(
                          booking.status
                        )}`}
                      >
                        {booking.status}
                      </span>

                    </div>

                    {/* Visit Details */}
                    <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-[var(--text-secondary)]">

                      <span className="inline-flex items-center gap-2">
                        <CalendarDays
                          size={16}
                          className="text-[var(--accent)]"
                        />
                        {booking.date}
                      </span>

                      <span className="inline-flex items-center gap-2">
                        <Clock
                          size={16}
                          className="text-[var(--accent)]"
                        />
                        {booking.time}
                      </span>

                    </div>

                    {/* Booking ID */}
                    <p className="mt-3 text-xs text-[var(--text-secondary)]">
                      Booking ID: {booking.visitCode || booking.id}
                    </p>

                    {/* Location */}
                    {booking.locationUrl && (
                      <a
                        href={booking.locationUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-[var(--accent)] transition-colors hover:text-[var(--accent-hover)] hover:underline"
                      >
                        <MapPin size={16} />
                        View Location
                      </a>
                    )}

                    {/* Staff Actions */}
                    {booking.status === 'Booked' && (
                      <div className="mt-4 flex flex-wrap gap-2 border-t border-[var(--border-color)] pt-4">

                        <button
                          type="button"
                          onClick={() =>
                            handleVisitStatus(booking.id, 'Completed')
                          }
                          disabled={updatingId === booking.id}
                          className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <CheckCircle2 size={15} />
                          Completed
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            handleVisitStatus(booking.id, 'No Show')
                          }
                          disabled={updatingId === booking.id}
                          className="rounded-lg border border-[var(--accent)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--accent)] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          No Show
                        </button>

                        <button
                          type="button"
                          onClick={() => cancelBooking(booking.id)}
                          disabled={updatingId === booking.id}
                          className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-color)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface)] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <XCircle size={15} />
                          Cancel Visit
                        </button>

                      </div>
                    )}

                    {updatingId === booking.id && (
                      <p className="mt-2 text-xs text-[var(--text-secondary)]">
                        Updating visit status...
                      </p>
                    )}

                  </div>
                ))}

              </div>
            )}

          </section>
        </>
      )}
    </main>
  )
}

export default SiteVisits