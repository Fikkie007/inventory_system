import { useEffect, useState, useMemo } from 'react'
import toast from 'react-hot-toast'
import {
  itemApi,
  jenisApi,
  formatRupiah,
  type Item,
  type JenisItem,
  type CreateItemInput,
  type UpdateItemInput,
  type CreateJenisInput,
} from '../lib/api'
import SearchInput from '../components/SearchInput'
import FormSelect from '../components/FormSelect'
import EmptyState from '../components/EmptyState'

export default function BarangList() {
  const [items, setItems] = useState<Item[]>([])
  const [jenisList, setJenisList] = useState<JenisItem[]>([])
  const [loading, setLoading] = useState(true)
  const [jenisLoading, setJenisLoading] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [editingItem, setEditingItem] = useState<Item | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [formData, setFormData] = useState<{
    nama: string
    satuan: string
    hargaSatuan: number
    keterangan: string
    jenisId: string | null
  }>({
    nama: '',
    satuan: '',
    hargaSatuan: 0,
    keterangan: '',
    jenisId: null,
  })
  const [showJenisForm, setShowJenisForm] = useState(false)
  const [newJenisNama, setNewJenisNama] = useState('')
  const [jenisFormLoading, setJenisFormLoading] = useState(false)

  useEffect(() => {
    loadData()
    loadJenisList()
  }, [])

  async function loadData() {
    try {
      setLoading(true)
      const [itemsRes, jenisRes] = await Promise.all([
        itemApi.list(),
        jenisApi.list(),
      ])
      setItems(itemsRes.data.data)
      setJenisList(jenisRes.data.data)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal memuat data')
    } finally {
      setLoading(false)
    }
  }

  async function loadJenisList() {
    try {
      setJenisLoading(true)
      const res = await jenisApi.list()
      setJenisList(res.data.data)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal memuat jenis')
    } finally {
      setJenisLoading(false)
    }
  }

  // Derived state: filtered items
  const filteredItems = useMemo(() => {
    if (!searchQuery.trim()) return items
    return items.filter((item) =>
      item.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.jenis?.nama?.toLowerCase().includes(searchQuery.toLowerCase()))
    )
  }, [items, searchQuery])

  // Jenis options for FormSelect
  const jenisOptions = useMemo(() =>
    jenisList.map((j) => ({ value: j.id, label: j.nama })),
  [jenisList])

  function openAddForm() {
    setEditingItem(null)
    setFormData({
      nama: '',
      satuan: '',
      hargaSatuan: 0,
      keterangan: '',
      jenisId: null,
    })
    setShowForm(true)
  }

  function openEditForm(item: Item) {
    setEditingItem(item)
    setFormData({
      nama: item.nama,
      satuan: item.satuan,
      hargaSatuan: item.hargaSatuan,
      keterangan: item.keterangan || '',
      jenisId: item.jenisId,
    })
    setShowForm(true)
  }

  function closeForm() {
    setShowForm(false)
    setEditingItem(null)
    setFormData({
      nama: '',
      satuan: '',
      hargaSatuan: 0,
      keterangan: '',
      jenisId: null,
    })
  }

  function openJenisForm() {
    setNewJenisNama('')
    setShowJenisForm(true)
  }

  function closeJenisForm() {
    setShowJenisForm(false)
    setNewJenisNama('')
  }

  async function handleAddJenis(e: React.FormEvent) {
    e.preventDefault()

    if (!newJenisNama.trim()) {
      toast.error('Nama jenis tidak boleh kosong')
      return
    }

    setJenisFormLoading(true)

    try {
      const input: CreateJenisInput = { nama: newJenisNama.trim() }
      const res = await jenisApi.create(input)
      toast.success('Jenis berhasil ditambahkan')
      setJenisList((prev) => [...prev, res.data.data])
      setFormData((prev) => ({ ...prev, jenisId: res.data.data.id }))
      closeJenisForm()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal menambah jenis')
    } finally {
      setJenisFormLoading(false)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (!formData.nama.trim()) {
      toast.error('Nama item wajib diisi')
      return
    }

    if (!formData.satuan.trim()) {
      toast.error('Satuan wajib diisi')
      return
    }

    if (formData.hargaSatuan < 0) {
      toast.error('Harga satuan tidak boleh minus')
      return
    }

    try {
      if (editingItem) {
        const updateData: UpdateItemInput = {
          nama: formData.nama.trim(),
          satuan: formData.satuan.trim(),
          hargaSatuan: formData.hargaSatuan,
          keterangan: formData.keterangan?.trim() || undefined,
          jenisId: formData.jenisId || undefined,
        }
        await itemApi.update(editingItem.id, updateData)
        toast.success('Item berhasil diupdate')
      } else {
        const createData: CreateItemInput = {
          nama: formData.nama.trim(),
          satuan: formData.satuan.trim(),
          hargaSatuan: formData.hargaSatuan,
          keterangan: formData.keterangan?.trim() || undefined,
          jenisId: formData.jenisId || undefined,
        }
        await itemApi.create(createData)
        toast.success('Item berhasil ditambahkan')
      }
      closeForm()
      loadData()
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
        <h1 className="text-2xl font-bold text-gray-800">Daftar Barang</h1>
        <div className="flex flex-col sm:flex-row gap-3">
          <SearchInput
            placeholder="Cari barang..."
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
            Tambah Barang
          </button>
        </div>
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
            <div className="px-6 py-4 border-b">
              <h2 className="text-lg font-semibold text-gray-800">
                {editingItem ? 'Edit Barang' : 'Tambah Barang Baru'}
              </h2>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nama Barang <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.nama}
                  onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  placeholder="Masukkan nama barang"
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Jenis
                </label>
                <div className="space-y-2">
                  <FormSelect
                    options={jenisOptions}
                    value={formData.jenisId}
                    onChange={(value) => setFormData({ ...formData, jenisId: value })}
                    placeholder="Pilih jenis..."
                    isClearable
                    isSearchable
                    isLoading={jenisLoading}
                  />
                  <button
                    type="button"
                    onClick={openJenisForm}
                    className="text-sm text-blue-600 hover:text-blue-800 flex items-center gap-1"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    + Tambah Jenis
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Satuan <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.satuan}
                  onChange={(e) => setFormData({ ...formData, satuan: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  placeholder="pcs, kg, liter, box, dll"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Harga Satuan <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">Rp</span>
                  <input
                    type="number"
                    min="0"
                    value={formData.hargaSatuan || ''}
                    onChange={(e) => setFormData({ ...formData, hargaSatuan: Number(e.target.value) })}
                    className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                    placeholder="0"
                  />
                </div>
                {formData.hargaSatuan > 0 && (
                  <p className="text-sm text-gray-500 mt-1">
                    Preview: {formatRupiah(formData.hargaSatuan)}
                  </p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Keterangan</label>
                <textarea
                  value={formData.keterangan}
                  onChange={(e) => setFormData({ ...formData, keterangan: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  rows={2}
                  placeholder="Keterangan tambahan"
                />
              </div>
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={closeForm}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 min-h-[42px]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 min-h-[42px]"
                >
                  {editingItem ? 'Update' : 'Simpan'}
                </button>
              </div>
            </form>

            {/* Quick Add Jenis Modal */}
            {showJenisForm && (
              <div className="absolute inset-0 bg-white rounded-lg shadow-xl flex flex-col">
                <div className="px-6 py-4 border-b">
                  <h3 className="text-lg font-semibold text-gray-800">Tambah Jenis Baru</h3>
                </div>
                <form onSubmit={handleAddJenis} className="p-6 space-y-4 flex-1">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nama Jenis <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={newJenisNama}
                      onChange={(e) => setNewJenisNama(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                      placeholder="Masukkan nama jenis..."
                      autoFocus
                    />
                  </div>
                  <div className="flex gap-3 pt-4">
                    <button
                      type="button"
                      onClick={closeJenisForm}
                      className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 min-h-[42px]"
                      disabled={jenisFormLoading}
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 min-h-[42px]"
                      disabled={jenisFormLoading}
                    >
                      {jenisFormLoading ? 'Menyimpan...' : 'Tambah'}
                    </button>
                  </div>
                </form>
              </div>
            )}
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
                  Nama Barang
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Jenis
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Satuan
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Harga Satuan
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
              {filteredItems.map((item) => (
                <tr key={item.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap font-medium text-gray-800">
                    {item.nama}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-gray-500">
                    {item.jenis?.nama || '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-gray-500">{item.satuan}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-right font-medium text-gray-800">
                    {formatRupiah(item.hargaSatuan)}
                  </td>
                  <td className="px-6 py-4 text-gray-500 text-sm">
                    {item.keterangan || '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    <button
                      onClick={() => openEditForm(item)}
                      className="px-3 py-1.5 text-sm text-blue-600 hover:text-blue-800 border border-blue-600 rounded-lg hover:bg-blue-50 min-h-[36px]"
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
              {filteredItems.length === 0 && searchQuery && (
                <tr>
                  <td colSpan={6}>
                    <EmptyState message={`Tidak ditemukan barang dengan nama '${searchQuery}'`} />
                  </td>
                </tr>
              )}
              {filteredItems.length === 0 && !searchQuery && (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                    Belum ada barang terdaftar. Klik "Tambah Barang" untuk menambah barang baru.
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