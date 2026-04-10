import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  storeApi,
  transactionApi,
  formatRupiah,
  formatDate,
  getCurrentMonthYear,
  formatMonthName,
  type StoreDetail,
  type Transaction,
  type TransactionFilters,
} from '../lib/api'
import MonthPicker from '../components/MonthPicker'

export default function TokoDetail() {
  const { id } = useParams<{ id: string }>()
  const [storeDetail, setStoreDetail] = useState<StoreDetail | null>(null)
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<TransactionFilters>({})
  const [bulan, setBulan] = useState(getCurrentMonthYear().bulan)
  const [tahun, setTahun] = useState(getCurrentMonthYear().tahun)

  useEffect(() => {
    if (id) {
      loadData()
    }
  }, [id, bulan, tahun])

  async function loadData() {
    setLoading(true)
    try {
      const [storeRes, txRes] = await Promise.all([
        storeApi.get(id!, { bulan, tahun }),
        transactionApi.list({ storeId: id, bulan, tahun }),
      ])
      setStoreDetail(storeRes.data.data)
      setTransactions(txRes.data.data)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal memuat data')
    } finally {
      setLoading(false)
    }
  }

  function handleMonthChange(newBulan: number, newTahun: number) {
    setBulan(newBulan)
    setTahun(newTahun)
    // Clear type filter when month changes
    setFilter({})
  }

  function getStokBadge(sisaStok: number) {
    if (sisaStok === 0) {
      return 'bg-red-100 text-red-800'
    } else if (sisaStok <= 10) {
      return 'bg-yellow-100 text-yellow-800'
    }
    return 'bg-green-100 text-green-800'
  }

  function clearFilters() {
    setFilter({})
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (!storeDetail) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Toko tidak ditemukan</p>
        <Link to="/toko" className="mt-4 text-blue-600 hover:text-blue-800">
          ← Kembali ke daftar toko
        </Link>
      </div>
    )
  }

  const { store, stok, totalNilaiStok } = storeDetail

  return (
    <div>
      {/* Header dengan MonthPicker */}
      <div className="mb-6">
        <Link to="/toko" className="text-blue-600 hover:text-blue-800 text-sm">
          ← Kembali ke daftar toko
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mt-2">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">{store.nama}</h1>
            {store.alamat && <p className="text-gray-500 mt-1">{store.alamat}</p>}
            {store.keterangan && <p className="text-gray-400 text-sm mt-1">{store.keterangan}</p>}
            <p className="text-sm text-gray-500 mt-1">
              Menampilkan data: {formatMonthName(storeDetail.bulan, storeDetail.tahun)}
            </p>
          </div>
          <MonthPicker
            bulan={bulan}
            tahun={tahun}
            onChange={handleMonthChange}
          />
        </div>
      </div>

      {/* Total Nilai Stok */}
      <div className="bg-blue-50 rounded-lg p-4 mb-6">
        <p className="text-sm text-blue-600">Total Nilai Stok ({formatMonthName(storeDetail.bulan, storeDetail.tahun)})</p>
        <p className="text-2xl font-bold text-blue-700">{formatRupiah(totalNilaiStok)}</p>
      </div>

      {/* Stok Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden mb-8">
        <div className="px-6 py-4 border-b">
          <h2 className="text-lg font-semibold text-gray-800">Stok Toko Ini ({formatMonthName(storeDetail.bulan, storeDetail.tahun)})</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Item
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Satuan
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Harga Satuan
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Sisa Stok
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Nilai Stok
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {stok.map((item) => (
                <tr key={item.itemId} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap font-medium text-gray-800">
                    {item.itemNama}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-gray-500">{item.satuan}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-gray-500">
                    {formatRupiah(item.hargaSatuan)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    <span
                      className={`inline-flex px-2 py-1 text-sm font-medium rounded-full ${getStokBadge(
                        item.sisaStok
                      )}`}
                    >
                      {item.sisaStok}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right font-medium text-gray-800">
                    {formatRupiah(item.nilaiStok)}
                  </td>
                </tr>
              ))}
              {stok.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                    Belum ada stok di toko ini pada periode {formatMonthName(storeDetail.bulan, storeDetail.tahun)}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Transaction History */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="px-6 py-4 border-b">
          <h2 className="text-lg font-semibold text-gray-800">Riwayat Transaksi ({formatMonthName(storeDetail.bulan, storeDetail.tahun)})</h2>
        </div>

        {/* Filter */}
        <div className="px-6 py-3 bg-gray-50 border-b flex flex-wrap gap-3 items-center">
          <select
            value={filter.type || ''}
            onChange={(e) => setFilter({ ...filter, type: e.target.value as TransactionFilters['type'] || undefined })}
            className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 min-h-[36px]"
          >
            <option value="">Semua Tipe</option>
            <option value="MASUK">MASUK</option>
            <option value="KELUAR">KELUAR</option>
            <option value="REJECT">REJECT</option>
          </select>

          {filter.type && (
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
                  <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                    Belum ada transaksi di toko ini pada periode {formatMonthName(storeDetail.bulan, storeDetail.tahun)}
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