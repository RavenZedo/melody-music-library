import { useState } from 'react'
import { validatePlaylistForm } from '../utilities/validators'
import Modal from './Modal'

function PlaylistFormBody({ initialData, submitting, onClose, onSubmit }) {
  const isEditing = Boolean(initialData?._id)
  const [name, setName] = useState(initialData?.name || '')
  const [description, setDescription] = useState(initialData?.description || '')
  const [errors, setErrors] = useState({})

  const handleSubmit = async (event) => {
    event.preventDefault()
    const validationErrors = validatePlaylistForm({ name, description })
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    await onSubmit({
      name: name.trim(),
      description: description.trim(),
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="playlist-name" className="mb-1.5 block text-sm font-medium text-zinc-200">
          Playlist name
        </label>
        <input
          id="playlist-name"
          type="text"
          value={name}
          onChange={(event) => {
            setName(event.target.value)
            setErrors((prev) => ({ ...prev, name: undefined }))
          }}
          placeholder="e.g., Late Night Focus"
          maxLength={80}
          className="w-full rounded-xl border border-zinc-800 bg-[#0d1014] px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
        />
        {errors.name && <p className="mt-1 text-xs text-red-400">{errors.name}</p>}
      </div>

      <div>
        <label
          htmlFor="playlist-description"
          className="mb-1.5 block text-sm font-medium text-zinc-200"
        >
          Description <span className="text-zinc-500">(optional)</span>
        </label>
        <textarea
          id="playlist-description"
          rows={3}
          value={description}
          onChange={(event) => {
            setDescription(event.target.value)
            setErrors((prev) => ({ ...prev, description: undefined }))
          }}
          placeholder="Describe the mood or purpose of this playlist..."
          maxLength={300}
          className="w-full resize-none rounded-xl border border-zinc-800 bg-[#0d1014] px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
        />
        {errors.description && (
          <p className="mt-1 text-xs text-red-400">{errors.description}</p>
        )}
      </div>

      <div className="flex items-center justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onClose}
          disabled={submitting}
          className="rounded-lg border border-zinc-700 px-4 py-2 text-sm font-medium text-zinc-300 transition hover:bg-zinc-800 disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-60"
        >
          {submitting
            ? isEditing
              ? 'Saving...'
              : 'Creating...'
            : isEditing
              ? 'Save changes'
              : 'Create playlist'}
        </button>
      </div>
    </form>
  )
}

export default function PlaylistFormModal({
  isOpen,
  onClose,
  onSubmit,
  initialData = null,
  submitting = false,
}) {
  const isEditing = Boolean(initialData?._id)

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit playlist' : 'Create new playlist'}
      subtitle={
        isEditing
          ? 'Update the name or description of your playlist.'
          : 'Organize your favourite demo tracks into a custom collection.'
      }
    >
      {isOpen && (
        <PlaylistFormBody
          key={initialData?._id || 'new'}
          initialData={initialData}
          submitting={submitting}
          onClose={onClose}
          onSubmit={onSubmit}
        />
      )}
    </Modal>
  )
}
