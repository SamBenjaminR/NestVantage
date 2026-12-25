import { useEffect, useState } from 'react'
import {
  Users,
  CalendarDays,
  CheckCircle2,
  TrendingUp,
  BarChart3,
  RefreshCw,
  Timer,
  Headset,
  IndianRupee,
} from 'lucide-react'

import { getAllLeads } from '../services/leadService'
import { getVisitHistory } from '../services/siteVisitService'
import {
  getResponseTimeAnalytics,
  getCostPerVisitAnalytics,
} from '../services/analyticsService'

function getCurrentMonth() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

function formatResponseTime(seconds) {
  if (!seconds) return '0 sec'

  if (seconds < 60) return `${Math.round(seconds)} sec`

  if (seconds < 3600) {
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = Math.round(seconds % 60)

    return remainingSeconds
      ? `${minutes} min ${remainingSeconds} sec`
      : `${minutes} min`
  }

  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)

  return `${hours} hr ${minutes} min`
}

function formatCurrency(amount) {
  if (amount === null || amount === undefined) return 'N/A'

  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number(amount))
}

function ResponseTimeSection({
  title,
  description,
  averageSeconds,
  responseCount,
  sourceData,
  countLabel,
  emptyMessage,
  icon: Icon,
}) {
  return (
    <section className="rounded-xl border border-[var(--border-color)] bg-[var(--surface)] p-6 text-[var(--text-primary)]">
      <div className="flex items-center gap-2">
        <Icon size={20} className="text-[var(--accent)]" />
        <h2 className="font-semibold">{title}</h2>
      </div>

      <p className="mt-1 text-sm text-[var(--text-secondary)]">
        {description}
      </p>

      <div className="mt-5 flex flex-wrap items-end gap-4">
        <p className="text-3xl font-bold">
          {formatResponseTime(averageSeconds)}
        </p>

        <p className="pb-1 text-sm text-[var(--text-secondary)]">
          Based on {responseCount || 0} {countLabel}
        </p>
      </div>

      {sourceData.length > 0 ? (
        <div className="mt-6 border-t border-[var(--border-color)] pt-5">
          <h3 className="text-sm font-semibold">
            First Response Time by Lead Source
          </h3>

          <div className="mt-4 space-y-4">
            {sourceData.map(item => (
              <div
                key={item.source}
                className="flex flex-wrap items-center justify-between gap-2"
              >
                <span className="text-sm font-medium">
                  {item.source}
                </span>

                <div className="text-right">
                  <span className="text-sm font-semibold">
                    {formatResponseTime(item.averageResponseSeconds)}
                  </span>

                  <span className="ml-2 text-xs text-[var(--text-secondary)]">
                    ({item.responseCount} {countLabel})
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <p className="mt-5 text-sm text-[var(--text-secondary)]">
          {emptyMessage}
        </p>
      )}
    </section>
  )
}

function Analytics() {
  const [leads, setLeads] = useState([])
  const [visits, setVisits] = useState([])

  const [responseAnalytics, setResponseAnalytics] = useState({
    averageResponseSeconds: 0,
    responseCount: 0,
    bySource: [],
    averageHumanResponseSeconds: 0,
    humanResponseCount: 0,
    humanBySource: [],
  })

  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth)

  const [costAnalytics, setCostAnalytics] = useState({
    month: getCurrentMonth(),
    bySource: [],
  })

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function loadAnalytics() {
      try {
        setLoading(true)
        setError('')

        const [
          leadData,
          visitData,
          responseData,
          costData,
        ] = await Promise.all([
          getAllLeads(),
          getVisitHistory(),
          getResponseTimeAnalytics(),
          getCostPerVisitAnalytics(selectedMonth),
        ])

        if (cancelled) return

        setLeads(leadData)
        setVisits(visitData)
        setResponseAnalytics(responseData)
        setCostAnalytics(costData)
      } catch (err) {
        if (cancelled) return

        setError(
          err.response?.data?.message ||
          err.response?.data?.error ||
          'Unable to load analytics. Please check whether the backend is running.'
        )
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadAnalytics()

    return () => {
      cancelled = true
    }
  }, [selectedMonth])

  const totalLeads = leads.length
  const totalVisits = visits.length

  const booked = visits.filter(v => v.status === 'Booked').length
  const completed = visits.filter(v => v.status === 'Completed').length
  const noShow = visits.filter(v => v.status === 'No Show').length
  const cancelledVisits = visits.filter(v => v.status === 'Cancelled').length

  const decidedVisits = completed + noShow

  const showUpRate = decidedVisits > 0
    ? Math.round((completed / decidedVisits) * 100)
    : 0

  const leadsWithVisits = new Set(
    visits
      .filter(v => ['Booked', 'Completed'].includes(v.status))
      .map(v => v.lead?.id)
      .filter(Boolean)
  ).size

  const visitConversion = totalLeads > 0
    ? Math.round((leadsWithVisits / totalLeads) * 100)
    : 0

  const sourceCounts = leads.reduce((result, lead) => {
    const source = lead.source || 'Unknown'
    result[source] = (result[source] || 0) + 1
    return result
  }, {})

  const sourceData = Object.entries(sourceCounts)
    .sort((a, b) => b[1] - a[1])

  const maxSourceCount = Math.max(
    ...sourceData.map(([, count]) => count),
    1
  )

  const aiResponseSourceData = responseAnalytics.bySource || []
  const humanResponseSourceData = responseAnalytics.humanBySource || []
  const costSourceData = costAnalytics.bySource || []

  const metrics = [
    {
      title: 'Total Leads',
      value: totalLeads,
      description: 'Leads recorded in database',
      icon: Users,
    },
    {
      title: 'Total Site Visits',
      value: totalVisits,
      description: 'All visit records',
      icon: CalendarDays,
    },
    {
      title: 'Completed Visits',
      value: completed,
      description: 'Successfully completed',
      icon: CheckCircle2,
    },
    {
      title: 'Show-up Rate',
      value: `${showUpRate}%`,
      description: `${completed} completed out of ${decidedVisits} decided visits`,
      icon: TrendingUp,
    },
  ]

  if (loading) {
    return (
      <main className="min-w-0 flex-1 bg-[var(--app-bg)] p-6">
        <p className="text-[var(--text-on-canvas)] opacity-70">
          Loading analytics...
        </p>
      </main>
    )
  }

  if (error) {
    return (
      <main className="min-w-0 flex-1 bg-[var(--app-bg)] p-6">
        <h1 className="text-2xl font-bold text-[var(--text-on-canvas)]">
          Analytics
        </h1>

        <div className="mt-6 rounded-xl border border-[var(--border-color)] bg-[var(--surface)] p-5 text-[var(--text-primary)]">
          <p>{error}</p>

          <button
            onClick={() => window.location.reload()}
            className="mt-4 rounded-lg bg-[var(--accent)] px-4 py-2 text-white transition-colors hover:bg-[var(--accent-hover)]"
          >
            Try Again
          </button>
        </div>
      </main>
    )
  }

  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 bg-[var(--app-bg)] p-6 text-[var(--text-on-canvas)]">

      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">
            Analytics
          </h1>

          <p className="mt-1 text-sm opacity-70">
            Lead and site-visit performance overview
          </p>

          <p className="mt-1 text-xs opacity-60">
            Based on records currently stored in the database
          </p>
        </div>

        <button
          onClick={() => window.location.reload()}
          className="flex items-center gap-2 rounded-lg border border-[var(--border-color)] bg-[var(--surface)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-elevated)]"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map(metric => {
          const Icon = metric.icon

          return (
            <div
              key={metric.title}
              className="rounded-xl border border-[var(--border-color)] bg-[var(--surface)] p-5 text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-elevated)]"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-[var(--text-secondary)]">
                  {metric.title}
                </p>

                <div className="rounded-lg bg-[var(--accent)] p-2 text-white">
                  <Icon size={20} />
                </div>
              </div>

              <h2 className="mt-4 text-3xl font-bold">
                {metric.value}
              </h2>

              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                {metric.description}
              </p>
            </div>
          )
        })}
      </div>

      {/* AI Response Time */}
      <ResponseTimeSection
        title="Average AI First Response Time"
        description="Time between a buyer's first message and the first AI reply"
        averageSeconds={responseAnalytics.averageResponseSeconds}
        responseCount={responseAnalytics.responseCount}
        sourceData={aiResponseSourceData}
        countLabel="conversations"
        emptyMessage="No linked conversations with response data available yet."
        icon={Timer}
      />

      {/* Human Response Time */}
      <ResponseTimeSection
        title="Average Human First Response Time"
        description="Time between lead creation and the first recorded sales response"
        averageSeconds={responseAnalytics.averageHumanResponseSeconds}
        responseCount={responseAnalytics.humanResponseCount}
        sourceData={humanResponseSourceData}
        countLabel="leads"
        emptyMessage="No leads have a recorded human response yet. Use Mark as Responded on a lead to start tracking."
        icon={Headset}
      />

      {/* Cost per Completed Visit */}
      <section className="rounded-xl border border-[var(--border-color)] bg-[var(--surface)] p-6 text-[var(--text-primary)]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <IndianRupee size={20} className="text-[var(--accent)]" />

              <h2 className="font-semibold">
                Cost per Completed Visit by Source
              </h2>
            </div>

            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Monthly marketing spend divided by completed site visits
            </p>
          </div>

          <input
            type="month"
            value={selectedMonth}
            max={getCurrentMonth()}
            onChange={event => setSelectedMonth(event.target.value)}
            className="rounded-lg border border-[var(--border-color)] bg-[var(--input-bg)] px-3 py-2 text-sm text-[var(--input-text)] outline-none focus:ring-2 focus:ring-[var(--accent)]"
          />
        </div>

        <div className="mt-5 overflow-x-auto">
          {costSourceData.length === 0 ? (
            <p className="py-5 text-sm text-[var(--text-secondary)]">
              No marketing spend or completed visit data available for this month.
            </p>
          ) : (
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead>
                <tr className="bg-[var(--table-head-bg)] text-[var(--table-head-text)]">
                  <th className="rounded-l-lg px-3 py-3 font-semibold">Lead Source</th>
                  <th className="px-3 py-3 font-semibold">Marketing Spend</th>
                  <th className="px-3 py-3 font-semibold">Completed Visits</th>
                  <th className="rounded-r-lg px-3 py-3 font-semibold">Cost per Visit</th>
                </tr>
              </thead>

              <tbody>
                {costSourceData.map(item => (
                  <tr
                    key={item.source}
                    className="border-b border-[var(--border-color)] last:border-0"
                  >
                    <td className="px-3 py-3 font-medium">{item.source}</td>
                    <td className="px-3 py-3 text-[var(--text-secondary)]">
                      {formatCurrency(item.marketingSpend)}
                    </td>
                    <td className="px-3 py-3 text-[var(--text-secondary)]">
                      {item.completedVisits ?? 0}
                    </td>
                    <td className="px-3 py-3 font-semibold">
                      {formatCurrency(item.costPerVisit)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <p className="mt-4 text-xs text-[var(--text-secondary)]">
          N/A means marketing spend has not been entered or there are no completed visits for that source.
        </p>
      </section>

      {/* Visit Outcomes and Conversion */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">

        {/* Visit Outcomes */}
        <section className="rounded-xl border border-[var(--border-color)] bg-[var(--surface)] p-6 text-[var(--text-primary)]">
          <h2 className="font-semibold">
            Site Visit Outcomes
          </h2>

          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Breakdown of all recorded visits
          </p>

          <div className="mt-6 space-y-5">
            {[
              { label: 'Booked', value: booked },
              { label: 'Completed', value: completed },
              { label: 'No Show', value: noShow },
              { label: 'Cancelled', value: cancelledVisits },
            ].map(item => {
              const percentage = totalVisits > 0
                ? (item.value / totalVisits) * 100
                : 0

              return (
                <div key={item.label}>
                  <div className="mb-2 flex justify-between text-sm">
                    <span className="font-medium">{item.label}</span>
                    <span className="font-semibold">{item.value}</span>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-elevated)]">
                    <div
                      className="h-full rounded-full bg-[var(--accent)] transition-all"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        {/* Lead Conversion */}
        <section className="rounded-xl border border-[var(--border-color)] bg-[var(--surface)] p-6 text-[var(--text-primary)]">
          <h2 className="font-semibold">
            Lead Conversion
          </h2>

          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Leads with at least one site visit
          </p>

          <div className="mt-8 flex flex-col items-center">
            <div
              className="relative flex h-40 w-40 items-center justify-center rounded-full"
              style={{
                background: `conic-gradient(var(--accent) ${visitConversion}%, var(--surface-elevated) ${visitConversion}% 100%)`,
              }}
            >
              <div className="absolute inset-[14px] flex flex-col items-center justify-center rounded-full bg-[var(--surface)]">
                <p className="text-3xl font-bold">
                  {visitConversion}%
                </p>

                <p className="text-xs text-[var(--text-secondary)]">
                  Conversion
                </p>
              </div>
            </div>

            <div className="mt-6 flex w-full justify-around text-center">
              <div>
                <p className="text-xl font-bold">{leadsWithVisits}</p>
                <p className="text-xs text-[var(--text-secondary)]">
                  Leads with visits
                </p>
              </div>

              <div>
                <p className="text-xl font-bold">{totalLeads}</p>
                <p className="text-xs text-[var(--text-secondary)]">
                  Total leads
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Lead Sources */}
      <section className="rounded-xl border border-[var(--border-color)] bg-[var(--surface)] p-6 text-[var(--text-primary)]">
        <div className="flex items-center gap-2">
          <BarChart3 size={20} className="text-[var(--accent)]" />

          <h2 className="font-semibold">
            Leads by Source
          </h2>
        </div>

        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Number of leads generated by each source
        </p>

        {sourceData.length === 0 ? (
          <p className="mt-6 text-sm text-[var(--text-secondary)]">
            No lead source data available.
          </p>
        ) : (
          <div className="mt-6 space-y-5">
            {sourceData.map(([source, count]) => (
              <div key={source}>
                <div className="mb-2 flex justify-between text-sm">
                  <span className="font-medium">{source}</span>
                  <span className="text-[var(--text-secondary)]">
                    {count} leads
                  </span>
                </div>

                <div className="h-3 overflow-hidden rounded-full bg-[var(--surface-elevated)]">
                  <div
                    className="h-full rounded-full bg-[var(--accent)]"
                    style={{
                      width: `${(count / maxSourceCount) * 100}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Recent Site Visits */}
      <section className="rounded-xl border border-[var(--border-color)] bg-[var(--surface)] p-6 text-[var(--text-primary)]">
        <h2 className="font-semibold">
          Recent Site Visits
        </h2>

        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Latest visit records and their outcomes
        </p>

        {visits.length === 0 ? (
          <p className="mt-6 text-sm text-[var(--text-secondary)]">
            No site visits recorded yet.
          </p>
        ) : (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead>
                <tr className="bg-[var(--table-head-bg)] text-[var(--table-head-text)]">
                  <th className="rounded-l-lg px-3 py-3 font-semibold">Visit ID</th>
                  <th className="px-3 py-3 font-semibold">Buyer</th>
                  <th className="px-3 py-3 font-semibold">Project</th>
                  <th className="px-3 py-3 font-semibold">Date</th>
                  <th className="rounded-r-lg px-3 py-3 font-semibold">Status</th>
                </tr>
              </thead>

              <tbody>
                {[...visits]
                  .sort((a, b) =>
                    new Date(`${b.visitDate}T${b.visitTime}`) -
                    new Date(`${a.visitDate}T${a.visitTime}`)
                  )
                  .slice(0, 10)
                  .map(visit => (
                    <tr
                      key={visit.id}
                      className="border-b border-[var(--border-color)] last:border-0"
                    >
                      <td className="px-3 py-3 font-medium">
                        {visit.visitCode}
                      </td>

                      <td className="px-3 py-3 text-[var(--text-secondary)]">
                        {visit.lead?.buyerName || 'Unknown'}
                      </td>

                      <td className="px-3 py-3 text-[var(--text-secondary)]">
                        {visit.projectName}
                      </td>

                      <td className="px-3 py-3 text-[var(--text-secondary)]">
                        {visit.visitDate}
                      </td>

                      <td className="px-3 py-3">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                            visit.status === 'Completed'
                              ? 'bg-[var(--accent)] text-white'
                              : visit.status === 'No Show'
                                ? 'border border-[var(--accent)] text-[var(--text-primary)]'
                                : visit.status === 'Cancelled'
                                  ? 'bg-[var(--table-head-bg)] text-[var(--table-head-text)]'
                                  : 'bg-[var(--surface-elevated)] text-[var(--text-primary)]'
                          }`}
                        >
                          {visit.status}
                        </span>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  )
}

export default Analytics