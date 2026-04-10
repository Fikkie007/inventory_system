import { useEffect, useState, useMemo } from 'react'
import toast from 'react-hot-toast'
import {
  storeApi,
  itemApi,
  transactionApi,
  formatRupiah,
  formatDate,
  getCurrentMonthYear,
  formatMonthName,
  type Store,
  type Item,
  type Transaction,
  type CreateTransactionInput,
  type TransactionFilters,
  type SisaStok,
} from '../lib/api'
import ConfirmDialog from '../components/ConfirmDialog'
import FormSelect from '../components/FormSelect'
import MonthPicker from '../components/MonthPicker'

export default function Transaksi() {
  const [stores, setStores] = useState<Store[]>([])
  const [items, setItems] = useState<Item[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)
  const [storesLoading, setStoresLoading] = useState(false)
  const [itemsLoading, setItemsLoading] = useState(false)

  // Filter state (for riwayat)
  const [filters, setFilters] = useState<TransactionFilters>({})
  const [bulan, setBulan] = useState(getCurrentMonthYear().bulan)
  const [tahun, setTahun] = useState(getCurrentMonthYear().tahun)

  // Form state
  const [showForm, setShowForm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formData, setFormData] = useState<CreateTransactionInput>({
    storeId: '',
    itemId: '',
    type: 'MASUK',
    jumlah: 0,
    keterangan: '',
  })
  const [sisaStok, setSisaStok] = useState<SisaStok | null>(null)
  const [checkingStok, setCheckingStok] = useState(false)

  // Confirm dialog state
  const [showConfirm, setShowConfirm] = useState(false)

  useEffect(() => {
    loadData()
  }, [bulan, tahun, filters.type, filters.storeId])

  // Check stok when storeId, itemId, or type changes for KELUAR/REJECT
  // Use bulan/tahun from filter for stok check
  useEffect(() => {
    if (
      formData.storeId &&
      formData.itemId &&
      (formData.type === 'KELUAR' || formData.type === 'REJECT')
    ) {
      checkSisaStok()
    } else {
      setSisaStok(null)
    }
  }, [formData.storeId, formData.itemId, formData.type, bulan, tahun])

  async function loadData() {
    try {
      setLoading(true)
      setStoresLoading(true)
      setItemsLoading(true)

      const [storeRes, itemRes, txRes] = await Promise.all([
        storeApi.list(),
        itemApi.list(),
        transactionApi.list({ bulan, tahun, ...filters }),
      ])

      setStores(storeRes.data.data)
      setItems(itemRes.data.data)
      setTransactions(txRes.data.data)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal memuat data')
    } finally {
      setLoading(false)
      setStoresLoading(false)
      setItemsLoading(false)
    }
  }

  // Options for FormSelect
  const storeOptions = useMemo(() =>
    stores.map((s) => ({ value: s.id, label: s.nama })),
  [stores])

  const itemOptions = useMemo(() =>
    items.map((i) => ({
      value: i.id,
      label: `${i.nama} — ${i.jenis?.nama ?? '-'} — ${formatRupiah(i.hargaSatuan)}/${i.satuan}`
    })),
  [items])

  async function checkSisaStok() {
    if (!formData.storeId || !formData.itemId) return

    setCheckingStok(true)
    try {
      // Use bulan/tahun from MonthPicker for stok validation
      const res = await transactionApi.getStok(formData.storeId, formData.itemId, { bulan, tahun })
      setSisaStok(res.data.data)
    } catch {
      setSisaStok(null)
    } finally {
      setCheckingStok(false)
    }
  }

  function openForm() {
    setFormData({
      storeId: '',
      itemId: '',
      type: 'MASUK',
      jumlah: 0,
      keterangan: '',
    })
    setSisaStok(null)
    setShowForm(true)
  }

  function closeForm() {
    setShowForm(false)
    setSisaStok(null)
  }

  function getSelectedItem() {
    return items.find((i) => i.id === formData.itemId)
  }

  function getTotalHarga() {
    const item = getSelectedItem()
    if (!item || formData.jumlah <= 0) return 0
    return item.hargaSatuan * formData.jumlah
  }

  function validateForm(): boolean {
    if (!formData.storeId) {
      toast.error('Toko wajib dipilih')
      return false
    }

    if (!formData.itemId) {
      toast.error('Item wajib dipilih')
      return false
    }

    if (formData.jumlah <= 0) {
      toast.error('Jumlah harus lebih dari 0')
      return false
    }

    // Validate stock for KELUAR/REJECT
    if ((formData.type === 'KELUAR' || formData.type === 'REJECT') && sisaStok) {
      if (formData.jumlah > sisaStok.sisaStok) {
        toast.error(
          `Stok tidak cukup di bulan ${sisaStok.bulan}/${sisaStok.tahun}. Sisa stok: ${sisaStok.sisaStok} ${sisaStok.satuan}`
        )
        return false
      }
    }

    return true
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (!validateForm()) return

    // Show confirmation for KELUAR/REJECT
    if (formData.type === 'KELUAR' || formData.type === 'REJECT') {
      setShowConfirm(true)
    } else {
      submitTransaction()
    }
  }

  async function submitTransaction() {
    setSubmitting(true)
    setShowConfirm(false)
    try {
      await transactionApi.create(formData)
      toast.success('Transaksi berhasil disimpan')
      closeForm()
      loadData()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal menyimpan transaksi')
    } finally {
      setSubmitting(false)
    }
  }

  function handleMonthChange(newBulan: number, newTahun: number) {
    setBulan(newBulan)
    setTahun(newTahun)
    // Clear filters when month changes
    setFilters({})
  }

  function clearFilters() {
    setFilters({})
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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Transaksi</h1>
        <button
          onClick={openForm}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors min-h-[44px]"
        >
          + Catat Transaksi
        </button>
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-lg my-8">
            <div className="px-6 py-4 border-b">
              <h2 className="text-lg font-semibold text-gray-800">Catat Transaksi Baru</h2>
              <p className="text-sm text-gray-500 mt-1">
                Stok akan divalidasi berdasarkan periode: {formatMonthName(bulan, tahun)}
              </p>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Toko <span className="text-red-500">*</span>
                </label>
                <FormSelect
                  options={storeOptions}
                  value={formData.storeId}
                  onChange={(value) => setFormData({ ...formData, storeId: value ?? '' })}
                  placeholder="Pilih toko..."
                  isClearable
                  isSearchable
                  isLoading={storesLoading}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Item <span className="text-red-500">*</span>
                </label>
                <FormSelect
                  options={itemOptions}
                  value={formData.itemId}
                  onChange={(value) => setFormData({ ...formData, itemId: value ?? '' })}
                  placeholder="Pilih barang..."
                  isClearable
                  isSearchable
                  isLoading={itemsLoading}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tipe Transaksi <span className="text-red-500">*</span>
                </label>
                <div className="flex gap-2">
                  {(['MASUK', 'KELUAR', 'REJECT'] as const).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setFormData({ ...formData, type })}
                      className={`flex-1 py-2 rounded-lg border font-medium transition-colors min-h-[44px] ${
                        formData.type === type
                          ? type === 'MASUK'
                            ? 'bg-green-600 text-white border-green-600'
                            : type === 'KELUAR'
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-red-600 text-white border-red-600'
                          : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {/* Sisa Stok Info for KELUAR/REJECT */}
              {(formData.type === 'KELUAR' || formData.type === 'REJECT') && formData.storeId && formData.itemId && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                  {checkingStok ? (
                    <p className="text-yellow-700">Mengecek sisa stok...</p>
                  ) : sisaStok ? (
                    <div>
                      <p className="text-yellow-800">
                        <span className="font-medium">Sisa Stok ({formatMonthName(sisaStok.bulan, sisaStok.tahun)}):</span>{' '}
                        {sisaStok.sisaStok} {sisaStok.satuan}
                      </p>
                      <p className="text-xs text-yellow-600 mt-1">
                        Stok dihitung berdasarkan periode filter di halaman ini
                      </p>
                    </div>
                  ) : (
                    <p className="text-yellow-700">Pilih toko dan item untuk melihat sisa stok</p>
                  )}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Jumlah <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  min="1"
                  value={formData.jumlah || ''}
                  onChange={(e) => setFormData({ ...formData, jumlah: Number(e.target.value) })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 min-h-[44px]"
                  placeholder="Masukkan jumlah"
                />
              </div>

              {/* Preview */}
              {formData.itemId && formData.jumlah > 0 && (
                <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Harga Satuan</span>
                    <span className="font-medium">{formatRupiah(getSelectedItem()?.hargaSatuan || 0)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Jumlah</span>
                    <span className="font-medium">
                      {formData.jumlah} {getSelectedItem()?.satuan}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-gray-200">
                    <span className="font-medium text-gray-700">Total Harga</span>
                    <span className="font-bold text-lg text-blue-600">
                      {formatRupiah(getTotalHarga())}
                    </span>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tanggal Transaksi</label>
                <input
                  type="date"
                  value={formData.tanggal || ''}
                  onChange={(e) => setFormData({ ...formData, tanggal: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 min-h-[44px]"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Kosongkan untuk menggunakan tanggal hari ini
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Keterangan</label>
                <textarea
                  value={formData.keterangan}
                  onChange={(e) => setFormData({ ...formData, keterangan: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  rows={2}
                  placeholder="Keterangan tambahan"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={closeForm}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 min-h-[44px]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 min-h-[44px]"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Dialog */}
      <ConfirmDialog
        isOpen={showConfirm}
        title={`Konfirmasi ${formData.type}`}
        message={`Apakah Anda yakin ingin mencatat transaksi ${formData.type} sebanyak ${formData.jumlah} ${getSelectedItem()?.satuan || 'unit'}?`}
        confirmText="Ya, Simpan"
        cancelText="Batal"
        confirmVariant={formData.type === 'REJECT' ? 'danger' : 'warning'}
        onConfirm={submitTransaction}
        onCancel={() => setShowConfirm(false)}
        loading={submitting}
      />

      {/* Transaction History Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="px-6 py-4 border-b flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-gray-800">Riwayat Transaksi</h2>
            <p className="text-sm text-gray-500">
              Menampilkan data: {formatMonthName(bulan, tahun)}
            </p>
          </div>
          <MonthPicker
            bulan={bulan}
            tahun={tahun}
            onChange={handleMonthChange}
          />
        </div>

        {/* Filters */}
        <div className="px-6 py-3 bg-gray-50 border-b flex flex-wrap gap-3 items-center">
          <select
            value={filters.type || ''}
            onChange={(e) => setFilters({ ...filters, type: e.target.value as TransactionFilters['type'] || undefined })}
            className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 min-h-[36px]"
          >
            <option value="">Semua Tipe</option>
            <option value="MASUK">MASUK</option>
            <option value="KELUAR">KELUAR</option>
            <option value="REJECT">REJECT</option>
          </select>

          <select
            value={filters.storeId || ''}
            onChange={(e) => setFilters({ ...filters, storeId: e.target.value || undefined })}
            className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 min-h-[36px]"
          >
            <option value="">Semua Toko</option>
            {stores.map((store) => (
              <option key={store.id} value={store.id}>
                {store.nama}
              </option>
            ))}
          </select>

          {(filters.type || filters.storeId) && (
            <button
              onClick={clearFilters}
              className="px-3 py-1.5 text-sm text-red-600 hover:text-red-800 min-h-[36px]"
            >
              Reset Filter
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Tanggal
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Toko
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Item
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Tipe
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Jumlah
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Total Harga
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Keterangan
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {transactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {formatDate(tx.tanggal)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap font-medium text-gray-800">
                    {tx.store.nama}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-gray-800">
                    {tx.item.nama}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                        tx.type === 'MASUK'
                          ? 'bg-green-100 text-green-800'
                          : tx.type === 'KELUAR'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {tx.type}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-gray-800">
                    {tx.jumlah} {tx.item.satuan}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right font-medium text-gray-800">
                    {formatRupiah(tx.totalHarga)}
                  </td>
                  <td className="px-6 py-4 text-gray-500 text-sm">
                    {tx.keterangan || '-'}
                  </td>
                </tr>
              ))}
              {transactions.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                    Belum ada transaksi pada periode {formatMonthName(bulan, tahun)}. Klik "Catat Transaksi" untuk menambah transaksi baru.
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