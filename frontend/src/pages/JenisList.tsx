import { useEffect, useState, useMemo } from 'react'
import toast from 'react-hot-toast'
import { jenisApi, type JenisItem, type CreateJenisInput, type UpdateJenisInput } from '../lib/api'
import SearchInput from '../components/SearchInput'
import EmptyState from '../components/EmptyState'
import ConfirmDialog from '../components/ConfirmDialog'

export default function JenisList() {
  const [jenisItems, setJenisItems] = useState<JenisItem[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingJenis, setEditingJenis] = useState<JenisItem | null>(null)
  const [formData, setFormData] = useState({ nama: '' })
  const [formLoading, setFormLoading] = useState(false)
  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean
    jenis: JenisItem | null
  }>({ open: false, jenis: null })
  const [deleteLoading, setDeleteLoading] = useState(false)

  useEffect(() => {
    loadJenis()
  }, [])

  async function loadJenis() {
    try {
      setLoading(true)
      const res = await jenisApi.list()
      setJenisItems(res.data.data)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal memuat data')
    } finally {
      setLoading(false)
    }
  }

  // Derived state: filtered jenis items
  const filteredJenis = useMemo(() => {
    if (!searchQuery.trim()) return jenisItems
    return jenisItems.filter((jenis) =>
      jenis.nama.toLowerCase().includes(searchQuery.toLowerCase())
    )
  }, [jenisItems, searchQuery])

  function openAddModal() {
    setEditingJenis(null)
    setFormData({ nama: '' })
    setModalOpen(true)
  }

  function openEditModal(jenis: JenisItem) {
    setEditingJenis(jenis)
    setFormData({ nama: jenis.nama })
    setModalOpen(true)
  }

  function closeModal() {
    setModalOpen(false)
    setEditingJenis(null)
    setFormData({ nama: '' })
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (!formData.nama.trim()) {
      toast.error('Nama jenis tidak boleh kosong')
      return
    }

    setFormLoading(true)

    try {
      if (editingJenis) {
        const input: UpdateJenisInput = { nama: formData.nama.trim() }
        const res = await jenisApi.update(editingJenis.id, input)
        toast.success('Jenis berhasil diupdate')
        setJenisItems((prev) =>
          prev.map((j) => (j.id === editingJenis.id ? res.data.data : j))
        )
      } else {
        const input: CreateJenisInput = { nama: formData.nama.trim() }
        const res = await jenisApi.create(input)
        toast.success('Jenis berhasil ditambahkan')
        setJenisItems((prev) => [...prev, res.data.data])
      }
      closeModal()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal menyimpan data')
    } finally {
      setFormLoading(false)
    }
  }

  function openDeleteDialog(jenis: JenisItem) {
    setDeleteDialog({ open: true, jenis })
  }

  function closeDeleteDialog() {
    setDeleteDialog({ open: false, jenis: null })
    setDeleteLoading(false)
  }

  async function handleDelete() {
    if (!deleteDialog.jenis) return

    setDeleteLoading(true)

    try {
      await jenisApi.delete(deleteDialog.jenis.id)
      toast.success('Jenis berhasil dihapus')
      setJenisItems((prev) => prev.filter((j) => j.id !== deleteDialog.jenis!.id))
      closeDeleteDialog()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal menghapus jenis')
      setDeleteLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Jenis Item</h1>
        <div className="flex flex-col sm:flex-row gap-3">
          <SearchInput
            placeholder="Cari jenis..."
            value={searchQuery}
            onChange={setSearchQuery}
            debounceMs={300}
            className="w-full sm:w-64"
          />
          <button
            onClick={openAddModal}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center justify-center gap-2 min-h-[42px]"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Tambah Jenis
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Nama Jenis
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Jumlah Item
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredJenis.map((jenis) => (
                <tr key={jenis.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap font-medium text-gray-800">
                    {jenis.nama}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-gray-500">
                    {jenis.itemCount} item
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => openEditModal(jenis)}
                        className="px-3 py-1.5 text-sm text-blue-600 hover:text-blue-800 border border-blue-600 rounded-lg hover:bg-blue-50 min-h-[36px]"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => openDeleteDialog(jenis)}
                        className="px-3 py-1.5 text-sm text-red-600 hover:text-red-800 border border-red-600 rounded-lg hover:bg-red-50 min-h-[36px]"
                      >
                        Hapus
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredJenis.length === 0 && searchQuery && (
                <tr>
                  <td colSpan={3}>
                    <EmptyState message={`Tidak ditemukan jenis dengan nama '${searchQuery}'`} />
                  </td>
                </tr>
              )}
              {filteredJenis.length === 0 && !searchQuery && (
                <tr>
                  <td colSpan={3} className="px-6 py-12 text-center text-gray-500">
                    Belum ada jenis terdaftar
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black/50 bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
            <div className="px-6 py-4 border-b">
              <h2 className="text-lg font-semibold text-gray-800">
                {editingJenis ? 'Edit Jenis' : 'Tambah Jenis'}
              </h2>
            </div>
            <form onSubmit={handleSubmit} className="p-6">
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nama Jenis <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.nama}
                  onChange={(e) => setFormData({ nama: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  placeholder="Masukkan nama jenis..."
                  autoFocus
                />
              </div>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 min-h-[42px]"
                  disabled={formLoading}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 min-h-[42px]"
                  disabled={formLoading}
                >
                  {formLoading ? 'Menyimpan...' : editingJenis ? 'Simpan' : 'Tambah'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={deleteDialog.open}
        title="Hapus Jenis"
        message={
          (deleteDialog.jenis?.itemCount ?? 0) > 0
            ? `Jenis '${deleteDialog.jenis?.nama}' dipakai oleh ${deleteDialog.jenis?.itemCount} item. Hapus jenis ini?`
            : `Yakin ingin menghapus jenis '${deleteDialog.jenis?.nama}'?`
        }
        confirmText="Hapus"
        confirmVariant="danger"
        onConfirm={handleDelete}
        onCancel={closeDeleteDialog}
        loading={deleteLoading}
      />
    </div>
  )
}