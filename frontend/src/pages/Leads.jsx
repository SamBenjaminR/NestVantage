
import { useEffect, useMemo, useState } from 'react'
import {
  Search,
  Phone,
  Eye,
  Trash2,
  Copy,
  X,
  Plus,
} from 'lucide-react'

import {
  getAllLeads,
  getLeadById,
  createLead,
  updateLead,
  deleteLead,
  markAsResponded,
} from '../services/leadService'

import { useAuth } from '../context/AuthContext'

const emptyForm = {
  leadCode: '',
  buyerName: '',
  phone: '',
  source: 'Website',
  projectName: 'Project 1',
  bhkType: '2 BHK',
  budget: '',
}

const inputClass =
  'w-full rounded-lg border border-[var(--border-color)] bg-[var(--input-bg)] px-3 py-2.5 text-sm text-[var(--input-text)] placeholder:text-[var(--text-secondary)] outline-none transition focus:border-[var(--accent)]'

const labelClass =
  'mb-1 block text-sm font-medium text-[var(--text-primary)]'

const secondaryButtonClass =
  'rounded-lg border border-[var(--border-color)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] transition hover:bg-[var(--surface-elevated)] hover:text-[var(--hover-text)]'

function Leads() {
  const [leads, setLeads] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [sourceFilter, setSourceFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')

  const { user } = useAuth()

  const [showAddForm, setShowAddForm] = useState(false)
  const [formData, setFormData] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  const [selectedLead, setSelectedLead] = useState(null)
  const [detailsLoading, setDetailsLoading] = useState(false)
  const [detailsError, setDetailsError] = useState('')

  const [editingLead, setEditingLead] = useState(null)
  const [editFormData, setEditFormData] = useState(emptyForm)
  const [editSaving, setEditSaving] = useState(false)
  const [editError, setEditError] = useState('')

  const [respondingLeadId, setRespondingLeadId] = useState(null)

  async function fetchLeads() {
    try {
      setLoading(true)
      setError('')

      const data = await getAllLeads()

      const formattedLeads = data.map((lead) => ({
        databaseId: lead.id,
        id: lead.leadCode,
        name: lead.buyerName,
        phone: lead.phone || '',
        source: lead.source || '',
        project: lead.projectName || '',
        configuration: lead.bhkType || '',
        budget: lead.budget || '',
        status: lead.status || 'New Lead',
        firstResponseAt: lead.firstResponseAt,
      }))

      setLeads(formattedLeads)
    } catch (err) {
      console.error('Failed to fetch leads:', err)
      setError('Unable to load leads. Please check the backend connection.')
    } finally {
      setLoading(false)
    }
  }

  async function handleViewLead(databaseId) {
    try {
      setEditingLead(null)
      setEditError('')
      setDetailsLoading(true)
      setDetailsError('')
      setSelectedLead(null)

      const data = await getLeadById(databaseId)

      setSelectedLead(data)
    } catch (err) {
      console.error('Failed to fetch lead details:', err)
      setDetailsError('Unable to load lead details. Please try again.')
    } finally {
      setDetailsLoading(false)
    }
  }

  function handleEditLead(lead) {
    setEditingLead({
      ...lead,
      databaseId: lead.id,
    })

    setEditFormData({
      leadCode: lead.leadCode || '',
      buyerName: lead.buyerName || '',
      phone: lead.phone || '',
      source: lead.source || 'Website',
      projectName: lead.projectName || 'Project 1',
      bhkType: lead.bhkType || '2 BHK',
      budget: lead.budget || '',
    })

    setSelectedLead(null)
  }

  async function handleUpdateLead(event) {
    event.preventDefault()

    try {
      setEditSaving(true)
      setEditError('')

      await updateLead(editingLead.databaseId, editFormData)

      await fetchLeads()

      const updatedLead = await getLeadById(editingLead.databaseId)
      setSelectedLead(updatedLead)
      setEditingLead(null)
    } catch (err) {
      console.error('Failed to update lead:', err)
      setEditError(
        err.response?.data?.error ||
        'Unable to update lead. Please try again.'
      )
    } finally {
      setEditSaving(false)
    }
  }

  async function handleDeleteLead(lead) {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${lead.name} (${lead.id})? This action cannot be undone.`
    )

    if (!confirmed) return

    try {
      await deleteLead(lead.databaseId)
      setSuccessMessage('Lead deleted successfully.')
      setSelectedLead(null)
      await fetchLeads()
    } catch (err) {
      console.error('Failed to delete lead:', err)
      setError(
        err.response?.data?.error ||
        'Unable to delete lead. Please try again.'
      )
    }
  }

  async function handleMarkAsResponded(lead) {
    try {
      setRespondingLeadId(lead.databaseId)
      setError('')
      setSuccessMessage('')

      const updatedLead = await markAsResponded(lead.databaseId)

      setLeads((previous) =>
        previous.map((item) =>
          item.databaseId === lead.databaseId
            ? {
                ...item,
                firstResponseAt: updatedLead.firstResponseAt,
              }
            : item
        )
      )

      if (selectedLead?.id === updatedLead.id) {
        setSelectedLead(updatedLead)
      }

      setSuccessMessage(`${lead.name} marked as contacted.`)
    } catch (err) {
      console.error('Failed to mark lead as responded:', err)
      setError('Unable to record the response. Please try again.')
    } finally {
      setRespondingLeadId(null)
    }
  }

  useEffect(() => {
    fetchLeads()
  }, [])

  const duplicateIds = useMemo(() => {
    const phoneCounts = {}

    leads.forEach((lead) => {
      if (!lead.phone) return

      const phone = lead.phone.replace(/\D/g, '').slice(-10)

      if (phone) {
        phoneCounts[phone] = (phoneCounts[phone] || 0) + 1
      }
    })

    return new Set(
      leads
        .filter((lead) => {
          if (!lead.phone) return false

          const phone = lead.phone.replace(/\D/g, '').slice(-10)
          return phoneCounts[phone] > 1
        })
        .map((lead) => lead.id)
    )
  }, [leads])

  const filteredLeads = useMemo(() => {
    return leads.filter((lead) => {
      const search = searchTerm.toLowerCase()

      const matchesSearch =
        lead.name.toLowerCase().includes(search) ||
        lead.id.toLowerCase().includes(search) ||
        lead.phone.includes(search)

      const matchesSource =
        sourceFilter === 'All' || lead.source === sourceFilter

      const matchesStatus =
        statusFilter === 'All' || lead.status === statusFilter

      return matchesSearch && matchesSource && matchesStatus
    })
  }, [leads, searchTerm, sourceFilter, statusFilter])

  const newLeads = leads.filter(
    (lead) => lead.status === 'New Lead'
  ).length

  const duplicateCount = duplicateIds.size

  function clearFilters() {
    setSearchTerm('')
    setSourceFilter('All')
    setStatusFilter('All')
  }

  function handleInputChange(event) {
    const { name, value } = event.target

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  async function handleAddLead(event) {
    event.preventDefault()
    setFormError('')
    setSuccessMessage('')

    if (!/^[0-9]{10}$/.test(formData.phone)) {
      setFormError('Enter a valid 10-digit phone number.')
      return
    }

    try {
      setSaving(true)

      await createLead({
        ...formData,
        budget: formData.budget.trim() || null,
      })

      setFormData(emptyForm)
      setShowAddForm(false)
      setSuccessMessage('Lead added successfully.')

      await fetchLeads()
    } catch (err) {
      console.error('Failed to create lead:', err)

      if (err.response?.status === 409) {
        setFormError(
          err.response?.data?.error ||
          'This lead already exists.'
        )
      } else if (err.response?.status === 400) {
        setFormError(
          'Please check the information entered and try again.'
        )
      } else {
        setFormError(
          'Unable to add lead. Please check the backend connection.'
        )
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="min-w-0 flex-1 bg-[var(--app-bg)] p-4 text-[var(--text-on-canvas)] sm:p-6 lg:p-8">

      {/* Page Header */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-on-canvas)]">
            Lead Management
          </h1>
          <p className="mt-1 text-sm text-[var(--text-on-canvas)] opacity-75">
            Manage and track all your property enquiries.
          </p>
        </div>

        <button
          onClick={() => {
            setShowAddForm(true)
            setFormError('')
            setSuccessMessage('')
          }}
          className="flex items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--accent-hover)]"
        >
          <Plus size={18} />
          Add New Lead
        </button>
      </div>

      {/* Success Message */}
      {successMessage && (
        <div className="mb-5 rounded-lg border border-[var(--accent)]/50 bg-[var(--surface)] p-4 text-sm text-[var(--text-primary)]">
          {successMessage}
        </div>
      )}

      {/* Add Lead Form */}
      {showAddForm && (
        <div className="mb-6 rounded-xl border border-[var(--border-color)] bg-[var(--surface)] p-5 text-[var(--text-primary)] sm:p-6">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                Add New Lead
              </h2>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                Enter the buyer's enquiry details.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowAddForm(false)
                setFormError('')
              }}
              className="rounded-lg p-2 text-[var(--text-secondary)] transition hover:bg-[var(--surface-elevated)] hover:text-[var(--hover-text)]"
              aria-label="Close form"
            >
              <X size={20} />
            </button>
          </div>

          {formError && (
            <div className="mb-4 rounded-lg border border-red-400/40 bg-red-500/10 p-3 text-sm text-red-300">
              {formError}
            </div>
          )}

          <form onSubmit={handleAddLead}>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {[
                { label: 'Lead Code *', name: 'leadCode', placeholder: 'Example: LD-58225', maxLength: 50 },
                { label: 'Buyer Name *', name: 'buyerName', placeholder: 'Enter buyer name', maxLength: 100 },
                { label: 'Phone Number *', name: 'phone', placeholder: '10-digit phone number', maxLength: 10 },
                { label: 'Lead Source *', name: 'source', type: 'select', options: ['Website', 'Property Portal', 'Social Media', 'Hoarding Call'] },
                { label: 'Project *', name: 'projectName', type: 'select', options: ['Project 1', 'Project 2'] },
                { label: 'Configuration *', name: 'bhkType', type: 'select', options: ['2 BHK', '3 BHK'] },
              ].map((field) => (
                <div key={field.name}>
                  <label className={labelClass}>
                    {field.label}
                  </label>

                  {field.type === 'select' ? (
                    <select
                      name={field.name}
                      value={formData[field.name]}
                      onChange={handleInputChange}
                      required
                      className={inputClass}
                    >
                      {field.options.map((option) => (
                        <option key={option}>{option}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      name={field.name}
                      value={formData[field.name]}
                      onChange={handleInputChange}
                      placeholder={field.placeholder}
                      maxLength={field.maxLength}
                      inputMode={field.name === 'phone' ? 'numeric' : undefined}
                      pattern={field.name === 'phone' ? '[0-9]{10}' : undefined}
                      required
                      className={inputClass}
                    />
                  )}
                </div>
              ))}

              <div className="md:col-span-2">
                <label className={labelClass}>
                  Budget (Optional)
                </label>
                <input
                  name="budget"
                  value={formData.budget}
                  onChange={handleInputChange}
                  placeholder="Example: 65L - 80L"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowAddForm(false)
                  setFormError('')
                }}
                className={secondaryButtonClass}
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save Lead'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Lead Summary Cards */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--surface)] p-5 text-[var(--text-primary)]">
          <p className="text-sm text-[var(--text-secondary)]">Total Leads</p>
          <h2 className="mt-2 text-2xl font-bold text-[var(--text-primary)]">
            {leads.length}
          </h2>
        </div>

        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--surface)] p-5 text-[var(--text-primary)]">
          <p className="text-sm text-[var(--text-secondary)]">New Leads</p>
          <h2 className="mt-2 text-2xl font-bold text-[var(--accent)]">
            {newLeads}
          </h2>
        </div>

        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--surface)] p-5 text-[var(--text-primary)]">
          <p className="text-sm text-[var(--text-secondary)]">Duplicate Records</p>
          <h2 className="mt-2 text-2xl font-bold text-[var(--accent)]">
            {duplicateCount}
          </h2>
        </div>
      </div>

      {/* Loading and Error Messages */}
      {loading && (
        <div className="mb-5 rounded-lg border border-[var(--accent)]/40 bg-[var(--surface)] p-4 text-sm text-[var(--text-primary)]">
          Loading leads from the database...
        </div>
      )}

      {error && (
        <div className="mb-5 rounded-lg border border-red-400/40 bg-red-500/10 p-4 text-sm text-red-300">
          {error}
        </div>
      )}

      {/* Search and Filters */}
      <div className="mb-5 flex flex-wrap items-center gap-3 rounded-xl border border-[var(--border-color)] bg-[var(--surface)] p-4">
        <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-[var(--border-color)] bg-[var(--input-bg)] px-3 py-2">
          <Search size={18} className="shrink-0 text-[var(--text-secondary)]" />
          <input
            type="text"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search name or lead ID..."
            className="w-full bg-transparent text-sm text-[var(--input-text)] placeholder:text-[var(--text-secondary)] outline-none"
          />
        </div>

        <select
          value={sourceFilter}
          onChange={(event) => setSourceFilter(event.target.value)}
          className={inputClass + ' sm:w-auto'}
        >
          <option value="All">All Sources</option>
          <option value="Property Portal">Property Portal</option>
          <option value="Social Media">Social Media</option>
          <option value="Hoarding Call">Hoarding Call</option>
          <option value="Website">Website</option>
        </select>

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          className={inputClass + ' sm:w-auto'}
        >
          <option value="All">All Statuses</option>
          <option value="New Lead">New Lead</option>
          <option value="Visit Booked">Visit Booked</option>
          <option value="Visited">Visited</option>
        </select>

        <button
          onClick={clearFilters}
          className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm text-[var(--text-secondary)] transition hover:bg-[var(--surface-elevated)] hover:text-[var(--hover-text)]"
        >
          <X size={15} /> Clear
        </button>
      </div>

      {/* Table Count */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-[var(--text-on-canvas)] opacity-75">
          Showing {filteredLeads.length} of {leads.length} records
        </p>

        <p className="flex items-center gap-1 text-xs font-medium text-[var(--accent)]">
          <Copy size={13} />
          {duplicateCount} records flagged as duplicates
        </p>
      </div>

      {/* Leads Table */}
      <div className="overflow-hidden rounded-xl border border-[var(--border-color)] bg-[var(--surface)]">
        <div className="border-b border-[var(--border-color)] p-5 text-[var(--text-primary)]">
          <h2 className="font-semibold">All Leads</h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Records retrieved from the NestVantage database.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[var(--table-head-bg)] text-xs uppercase text-[var(--table-head-text)]">
              <tr>
                <th className="px-5 py-4">Lead Details</th>
                <th className="px-5 py-4">Source</th>
                <th className="px-5 py-4">Requirement</th>
                <th className="px-5 py-4">Budget</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Duplicate Check</th>
                <th className="px-5 py-4 text-center">Action</th>
              </tr>
            </thead>

            <tbody className="text-[var(--text-primary)]">
              {filteredLeads.map((lead) => {
                const isDuplicate = duplicateIds.has(lead.id)

                return (
                  <tr
                    key={lead.id}
                    className="border-t border-[var(--border-color)] transition-colors hover:bg-[var(--surface-elevated)]"
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold text-[var(--text-primary)]">
                        {lead.name}
                      </p>
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">
                        {lead.id}
                      </p>
                      <p className="mt-1 flex items-center gap-1 text-xs text-[var(--text-secondary)]">
                        <Phone size={12} />
                        {lead.phone || 'Not provided'}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-[var(--text-primary)]">
                      {lead.source}
                    </td>

                    <td className="px-5 py-4 text-[var(--text-primary)]">
                      {lead.configuration}
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">
                        {lead.project}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-[var(--text-primary)]">
                      {lead.budget}
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-full bg-[var(--surface-secondary)] px-3 py-1 text-xs font-medium text-[var(--text-primary)]">
                        {lead.status}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      {isDuplicate ? (
                        <span className="rounded-full bg-[var(--accent)]/15 px-3 py-1 text-xs font-medium text-[var(--accent)]">
                          Duplicate
                        </span>
                      ) : (
                        <span className="text-xs text-[var(--text-secondary)]">
                          Not detected
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center justify-center gap-3">
                        {!lead.firstResponseAt && (
                          <button
                            title="Mark as Responded"
                            onClick={() => handleMarkAsResponded(lead)}
                            disabled={respondingLeadId === lead.databaseId}
                            className="rounded-lg border border-[var(--accent)]/70 px-3 py-2 text-xs font-semibold text-[var(--accent)] transition hover:bg-[var(--accent)] hover:text-white disabled:opacity-50"
                          >
                            {respondingLeadId === lead.databaseId
                              ? 'Saving...'
                              : 'Mark Responded'}
                          </button>
                        )}

                        <button
                          title="View lead"
                          onClick={() => handleViewLead(lead.databaseId)}
                          className="rounded-lg p-2 text-[var(--accent)] transition hover:bg-[var(--surface-elevated)]"
                        >
                          <Eye size={18} />
                        </button>

                        {(user?.role === 'ADMIN' || user?.role === 'SALES_HEAD') && (
                          <button
                            title="Delete lead"
                            onClick={() => handleDeleteLead(lead)}
                            className="rounded-lg p-2 text-red-400 transition hover:bg-red-500/15"
                          >
                            <Trash2 size={18} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}

              {!loading && !error && filteredLeads.length === 0 && (
                <tr>
                  <td
                    colSpan="7"
                    className="px-5 py-12 text-center text-sm text-[var(--text-secondary)]"
                  >
                    No leads found. Try changing your search or filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Lead Form */}
      {editingLead && (
        <div className="mb-6 rounded-xl border border-[var(--border-color)] bg-[var(--surface)] p-5 text-[var(--text-primary)] shadow-sm sm:p-6">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold">Edit Lead</h2>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                Update the buyer's information.
              </p>
            </div>

            <button
              onClick={() => {
                setEditingLead(null)
                setEditError('')
              }}
              className="rounded-lg p-2 text-[var(--text-secondary)] transition hover:bg-[var(--surface-elevated)] hover:text-[var(--hover-text)]"
              aria-label="Close edit form"
            >
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleUpdateLead}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[
                { label: 'Lead Code', key: 'leadCode', type: 'text' },
                { label: 'Buyer Name', key: 'buyerName', type: 'text' },
                { label: 'Phone Number', key: 'phone', type: 'text' },
                { label: 'Lead Source', key: 'source', type: 'select', options: ['Website', 'Property Portal', 'Social Media', 'Hoarding Call'] },
                { label: 'Project', key: 'projectName', type: 'select', options: ['Project 1', 'Project 2'] },
                { label: 'Configuration', key: 'bhkType', type: 'select', options: ['2 BHK', '3 BHK'] },
                { label: 'Budget', key: 'budget', type: 'text' },
              ].map((field) => (
                <div key={field.key}>
                  <label className={labelClass}>
                    {field.label}
                  </label>

                  {field.type === 'select' ? (
                    <select
                      value={editFormData[field.key]}
                      onChange={(e) => setEditFormData({ ...editFormData, [field.key]: e.target.value })}
                      className={inputClass}
                    >
                      {field.options.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={editFormData[field.key]}
                      onChange={(e) => setEditFormData({ ...editFormData, [field.key]: e.target.value })}
                      required={field.key !== 'budget'}
                      pattern={field.key === 'phone' ? '[0-9]{10}' : undefined}
                      maxLength={field.key === 'phone' ? 10 : undefined}
                      placeholder={field.key === 'budget' ? 'e.g. 65L - 80L' : undefined}
                      className={inputClass}
                    />
                  )}
                </div>
              ))}
            </div>

            {editError && (
              <p className="mt-4 rounded-lg border border-red-400/40 bg-red-500/10 p-3 text-sm text-red-300">
                {editError}
              </p>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditingLead(null)}
                className={secondaryButtonClass}
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={editSaving}
                className="rounded-lg bg-[var(--accent)] px-5 py-2 text-sm font-medium text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-50"
              >
                {editSaving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Lead Details Panel */}
      {(detailsLoading || detailsError || selectedLead) && (
        <div className="mb-6 rounded-xl border border-[var(--border-color)] bg-[var(--surface)] p-5 text-[var(--text-primary)] sm:p-6">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold">Lead Details</h2>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                Complete information retrieved from the database.
              </p>
            </div>

            <div className="flex items-center gap-2">
              {selectedLead && (
                <button
                  onClick={() => handleEditLead(selectedLead)}
                  className="rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white transition hover:bg-[var(--accent-hover)]"
                >
                  Edit Lead
                </button>
              )}

              <button
                onClick={() => {
                  setSelectedLead(null)
                  setDetailsError('')
                }}
                className="rounded-lg p-2 text-[var(--text-secondary)] transition hover:bg-[var(--surface-elevated)] hover:text-[var(--hover-text)]"
                aria-label="Close lead details"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          {detailsLoading && (
            <p className="text-sm text-[var(--accent)]">
              Loading lead details...
            </p>
          )}

          {detailsError && (
            <p className="rounded-lg border border-red-400/40 bg-red-500/10 p-3 text-sm text-red-300">
              {detailsError}
            </p>
          )}

          {selectedLead && (
            <>
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-xl font-bold">
                    {selectedLead.buyerName}
                  </h3>
                  <p className="mt-1 text-sm text-[var(--text-secondary)]">
                    {selectedLead.leadCode}
                  </p>
                </div>

                <span className="rounded-full bg-[var(--surface-secondary)] px-3 py-1.5 text-sm font-medium text-[var(--accent)]">
                  {selectedLead.status}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  ['Phone Number', selectedLead.phone || 'Not provided'],
                  ['Lead Source', selectedLead.source || 'Not provided'],
                  ['Project', selectedLead.projectName || 'Not provided'],
                  ['Configuration', selectedLead.bhkType || 'Not provided'],
                  ['Budget', selectedLead.budget || 'Not provided'],
                  ['Created At', selectedLead.createdAt ? new Date(selectedLead.createdAt).toLocaleString() : 'Not available'],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="rounded-lg border border-[var(--border-color)] bg-[var(--surface-secondary)] p-4"
                  >
                    <p className="text-xs text-[var(--text-secondary)]">
                      {label}
                    </p>
                    <p className="mt-2 font-medium text-[var(--text-primary)]">
                      {value}
                    </p>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </main>
  )
}

export default Leads
