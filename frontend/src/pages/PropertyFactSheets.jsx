
import { useEffect, useState } from 'react'
import api from '../api/axiosConfig'
import { Plus, Pencil, Trash2, RefreshCw } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const API = '/property-fact-sheets'

const emptyForm = {
  projectName: '',
  location: '',
  configurations: '',
  priceRange: '',
  amenities: '',
  description: '',
  active: true,
}

export default function PropertyFactSheets() {
  const { user } = useAuth()

  const isManager =
    user?.role === 'ADMIN' || user?.role === 'SALES_HEAD'

  const [facts, setFacts] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const loadFacts = async () => {
    try {
      setLoading(true)
      setError('')

      const endpoint = isManager ? API : `${API}/active`
      const response = await api.get(endpoint)

      setFacts(response.data)
    } catch {
      setError('Unable to load property fact sheets.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadFacts()
  }, [])

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target

    setForm({
      ...form,
      [name]: type === 'checkbox' ? checked : value,
    })
  }

  const handleEdit = (fact) => {
    setEditingId(fact.id)

    setForm({
      projectName: fact.projectName || '',
      location: fact.location || '',
      configurations: fact.configurations || '',
      priceRange: fact.priceRange || '',
      amenities: fact.amenities || '',
      description: fact.description || '',
      active: fact.active,
    })

    setShowForm(true)
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    try {
      setSaving(true)
      setError('')

      if (editingId) {
        await api.put(`${API}/${editingId}`, form)
      } else {
        await api.post(API, form)
      }

      setForm(emptyForm)
      setEditingId(null)
      setShowForm(false)

      await loadFacts()
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.response?.data ||
        'Unable to save property fact sheet.'
      )
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this property fact sheet?')) return

    try {
      setError('')
      await api.delete(`${API}/${id}`)
      await loadFacts()
    } catch {
      setError('Unable to delete property fact sheet.')
    }
  }

  const handleCancel = () => {
    setForm(emptyForm)
    setEditingId(null)
    setShowForm(false)
    setError('')
  }

  const inputStyle =
    'w-full rounded-lg border border-[var(--border-color)] bg-[var(--input-bg)] px-3 py-2 text-[var(--input-text)] outline-none transition focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]'

  const primaryButton =
    'flex items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-50'

  const secondaryButton =
    'flex items-center gap-2 rounded-lg border border-[var(--border-color)] bg-[var(--surface-secondary)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-elevated)]'

  return (
    <main className="min-w-0 flex-1 space-y-6 bg-[var(--app-bg)] p-4 text-[var(--text-on-canvas)] sm:p-6">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-on-canvas)]">
            Property Fact Sheets
          </h1>

          <p className="mt-1 text-sm text-[var(--text-on-canvas)] opacity-75">
            Manage verified property information used by the AI assistant.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={loadFacts}
            disabled={loading}
            className={secondaryButton}
          >
            <RefreshCw
              size={16}
              className={loading ? 'animate-spin' : ''}
            />
            Refresh
          </button>

          {isManager && (
            <button
              type="button"
              onClick={() => {
                setForm(emptyForm)
                setEditingId(null)
                setError('')
                setShowForm(true)
              }}
              className={primaryButton}
            >
              <Plus size={16} />
              Add Project
            </button>
          )}
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-lg border border-[var(--accent)] bg-[var(--surface)] p-3 text-sm text-[var(--text-primary)]">
          {String(error)}
        </div>
      )}

      {/* Add/Edit Form */}
      {isManager && showForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-xl border border-[var(--border-color)] bg-[var(--surface)] p-5"
        >
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">
            {editingId ? 'Edit Property Fact Sheet' : 'Add Property Fact Sheet'}
          </h2>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {[
              ['projectName', 'Project Name'],
              ['location', 'Location'],
              ['configurations', 'Configurations'],
              ['priceRange', 'Price Range'],
            ].map(([name, label]) => (
              <div key={name}>
                <label className="mb-1 block text-sm font-medium text-[var(--text-primary)]">
                  {label}
                </label>

                <input
                  name={name}
                  value={form[name]}
                  onChange={handleChange}
                  required={name === 'projectName' || name === 'location'}
                  className={inputStyle}
                />
              </div>
            ))}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-[var(--text-primary)]">
              Amenities
            </label>

            <textarea
              name="amenities"
              value={form.amenities}
              onChange={handleChange}
              rows="2"
              className={inputStyle}
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-[var(--text-primary)]">
              Description
            </label>

            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              rows="3"
              className={inputStyle}
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-[var(--text-primary)]">
            <input
              type="checkbox"
              name="active"
              checked={form.active}
              onChange={handleChange}
              className="accent-[var(--accent)]"
            />
            Active (available to AI assistant)
          </label>

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={saving}
              className={primaryButton}
            >
              {saving
                ? 'Saving...'
                : editingId
                  ? 'Update'
                  : 'Save'}
            </button>

            <button
              type="button"
              onClick={handleCancel}
              className={secondaryButton}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Property Fact Sheets */}
      {loading ? (
        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--surface)] p-6 text-center text-[var(--text-secondary)]">
          Loading fact sheets...
        </div>
      ) : facts.length === 0 ? (
        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--surface)] p-6 text-[var(--text-secondary)]">
          No property fact sheets found.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {facts.map((fact) => (
            <div
              key={fact.id}
              className="space-y-3 rounded-xl border border-[var(--border-color)] bg-[var(--surface)] p-5 transition-colors hover:bg-[var(--surface-secondary)]"
            >
              <div className="flex justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                    {fact.projectName}
                  </h2>

                  <p className="text-sm text-[var(--text-secondary)]">
                    {fact.location}
                  </p>
                </div>

                <span
                  className={`h-fit rounded-full border border-[var(--border-color)] px-3 py-1 text-xs font-semibold ${
                    fact.active
                      ? 'bg-[var(--accent)] text-white'
                      : 'bg-[var(--surface-secondary)] text-[var(--text-secondary)]'
                  }`}
                >
                  {fact.active ? 'Active' : 'Inactive'}
                </span>
              </div>

              <div className="space-y-2 text-sm text-[var(--text-primary)]">
                <p>
                  <strong>Configurations:</strong>{' '}
                  {fact.configurations || 'Not specified'}
                </p>

                <p>
                  <strong>Price:</strong>{' '}
                  {fact.priceRange || 'Not specified'}
                </p>

                <p>
                  <strong>Amenities:</strong>{' '}
                  {fact.amenities || 'Not specified'}
                </p>

                <p className="text-[var(--text-secondary)]">
                  {fact.description}
                </p>
              </div>

              {isManager && (
                <div className="flex gap-2 border-t border-[var(--border-color)] pt-3">
                  <button
                    type="button"
                    onClick={() => handleEdit(fact)}
                    className="flex items-center gap-2 rounded-lg border border-[var(--border-color)] px-3 py-2 text-sm text-[var(--text-primary)] transition-colors hover:bg-[var(--accent)] hover:text-white"
                  >
                    <Pencil size={15} />
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(fact.id)}
                    className="flex items-center gap-2 rounded-lg border border-[var(--border-color)] px-3 py-2 text-sm text-[var(--text-primary)] transition-colors hover:bg-[var(--accent)] hover:text-white"
                  >
                    <Trash2 size={15} />
                    Delete
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </main>
  )
}
