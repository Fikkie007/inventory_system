import { useEffect, useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  storeApi,
  type Store,
  type CreateStoreInput,
  type UpdateStoreInput,
} from '../lib/api'
import SearchInput from '../components/SearchInput'
import EmptyState from '../components/EmptyState'

export default function TokoList() {
  const [stores, setStores] = useState<Store[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingStore, setEditingStore] = useState<Store | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [formData, setFormData] = useState<CreateStoreInput>({
    nama: '',
    alamat: '',
    keterangan: '',
  })

  useEffect(() => {
    loadStores()
  }, [])

  async function loadStores() {
    try {
      const res = await storeApi.list()
      setStores(res.data.data)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal memuat data')
    } finally {
      setLoading(false)
    }
  }

  // Derived state: filtered stores
  const filteredStores = useMemo(() => {
    if (!searchQuery.trim()) return stores
    return stores.filter((store) =>
      store.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (store.alamat?.toLowerCase().includes(searchQuery.toLowerCase()))
    )
  }, [stores, searchQuery])

  function openAddForm() {
    setEditingStore(null)
    setFormData({ nama: '', alamat: '', keterangan: '' })
    setShowForm(true)
  }

  function openEditForm(store: Store) {
    setEditingStore(store)
    setFormData({
      nama: store.nama,
      alamat: store.alamat || '',
      keterangan: store.keterangan || '',
    })
    setShowForm(true)
  }

  function closeForm() {
    setShowForm(false)
    setEditingStore(null)
    setFormData({ nama: '', alamat: '', keterangan: '' })
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (!formData.nama.trim()) {
      toast.error('Nama toko wajib diisi')
      return
    }

    try {
      if (editingStore) {
        const updateData: UpdateStoreInput = {
          nama: formData.nama.trim(),
          alamat: formData.alamat?.trim() || undefined,
          keterangan: formData.keterangan?.trim() || undefined,
        }
        await storeApi.update(editingStore.id, updateData)
        toast.success('Toko berhasil diupdate')
      } else {
        const createData: CreateStoreInput = {
          nama: formData.nama.trim(),
          alamat: formData.alamat?.trim() || undefined,
          keterangan: formData.keterangan?.trim() || undefined,
        }
        await storeApi.create(createData)
        toast.success('Toko berhasil ditambahkan')
      }
      closeForm()
      loadStores()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal menyimpan data')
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
        <h1 className="text-2xl font-bold text-gray-800">Daftar Toko</h1>
        <div className="flex flex-col sm:flex-row gap-3">
          <SearchInput
            placeholder="Cari toko..."
            value={searchQuery}
            onChange={setSearchQuery}
            debounceMs={300}
            className="w-full sm:w-64"
          />
          <button
            onClick={openAddForm}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center justify-center gap-2 min-h-[42px]"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Tambah Toko
          </button>
        </div>
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
            <div className="px-6 py-4 border-b">
              <h2 className="text-lg font-semibold text-gray-800">
                {editingStore ? 'Edit Toko' : 'Tambah Toko Baru'}
              </h2>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nama Toko <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.nama}
                  onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Masukkan nama toko"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Alamat</label>
                <input
                  type="text"
                  value={formData.alamat}
                  onChange={(e) => setFormData({ ...formData, alamat: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Masukkan alamat toko"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Keterangan</label>
                <textarea
                  value={formData.keterangan}
                  onChange={(e) => setFormData({ ...formData, keterangan: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  rows={3}
                  placeholder="Keterangan tambahan"
                />
              </div>
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={closeForm}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  {editingStore ? 'Update' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Nama Toko
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Alamat
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Keterangan
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredStores.map((store) => (
                <tr key={store.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <Link
                      to={`/toko/${store.id}`}
                      className="text-blue-600 hover:text-blue-800 font-medium"
                    >
                      {store.nama}
                    </Link>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-gray-500">
                    {store.alamat || '-'}
                  </td>
                  <td className="px-6 py-4 text-gray-500">
                    {store.keterangan || '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => openEditForm(store)}
                        className="px-3 py-1.5 text-sm text-blue-600 hover:text-blue-800 border border-blue-600 rounded-lg hover:bg-blue-50 min-h-[36px]"
                      >
                        Edit
                      </button>
                      <Link
                        to={`/toko/${store.id}`}
                        className="px-3 py-1.5 text-sm text-green-600 hover:text-green-800 border border-green-600 rounded-lg hover:bg-green-50 inline-block min-h-[36px] leading-6"
                      >
                        Detail
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredStores.length === 0 && searchQuery && (
                <tr>
                  <td colSpan={4}>
                    <EmptyState message={`Tidak ditemukan toko dengan nama '${searchQuery}'`} />
                  </td>
                </tr>
              )}
              {filteredStores.length === 0 && !searchQuery && (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-gray-500">
                    Belum ada toko terdaftar. Klik "Tambah Toko" untuk menambah toko baru.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}