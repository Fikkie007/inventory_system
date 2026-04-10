import { useEffect, useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { dashboardApi, formatRupiah, getCurrentMonthYear, formatMonthName, type DashboardSummary } from '../lib/api'
import SearchInput from '../components/SearchInput'
import EmptyState from '../components/EmptyState'
import MonthPicker from '../components/MonthPicker'

export default function Dashboard() {
  const [data, setData] = useState<DashboardSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [searchToko, setSearchToko] = useState('')
  const [searchJenis, setSearchJenis] = useState('')
  const [bulan, setBulan] = useState(getCurrentMonthYear().bulan)
  const [tahun, setTahun] = useState(getCurrentMonthYear().tahun)

  useEffect(() => {
    loadDashboard()
  }, [bulan, tahun])

  async function loadDashboard() {
    setLoading(true)
    try {
      const res = await dashboardApi.summary({ bulan, tahun })
      setData(res.data.data)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal memuat data')
    } finally {
      setLoading(false)
    }
  }

  function handleMonthChange(newBulan: number, newTahun: number) {
    setBulan(newBulan)
    setTahun(newTahun)
  }

  // Derived state: filtered store summary
  const filteredStoreSummary = useMemo(() => {
    if (!data) return []
    if (!searchToko.trim()) return data.storeSummary
    return data.storeSummary.filter((store) =>
      store.nama.toLowerCase().includes(searchToko.toLowerCase())
    )
  }, [data, searchToko])

  // Derived state: filtered jenis summary
  const filteredJenisSummary = useMemo(() => {
    if (!data) return []
    if (!searchJenis.trim()) return data.jenisSummary
    return data.jenisSummary.filter((jenis) =>
      jenis.nama.toLowerCase().includes(searchJenis.toLowerCase())
    )
  }, [data, searchJenis])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Gagal memuat data dashboard</p>
        <button
          onClick={loadDashboard}
          className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          Coba Lagi
        </button>
      </div>
    )
  }

  return (
    <div>
      {/* Header dengan MonthPicker */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Dashboard</h1>
          <p className="text-sm text-gray-500 mt-1">
            Menampilkan data: {formatMonthName(data.bulan, data.tahun)}
          </p>
        </div>
        <MonthPicker
          bulan={bulan}
          tahun={tahun}
          onChange={handleMonthChange}
        />
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        <div className="bg-white rounded-lg shadow p-6">
          <p className="text-sm text-gray-500 mb-1">Total Toko</p>
          <p className="text-3xl font-bold text-gray-800">{data.totalToko}</p>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <p className="text-sm text-gray-500 mb-1">Total Item</p>
          <p className="text-3xl font-bold text-gray-800">{data.totalItem}</p>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <p className="text-sm text-gray-500 mb-1">Total Jenis</p>
          <p className="text-3xl font-bold text-gray-800">{data.totalJenis}</p>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <p className="text-sm text-gray-500 mb-1">Total Transaksi</p>
          <p className="text-3xl font-bold text-gray-800">{data.totalTransaksi}</p>
          <p className="text-xs text-gray-400 mt-1">({formatMonthName(data.bulan, data.tahun)})</p>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <p className="text-sm text-gray-500 mb-1">Total Nilai Stok</p>
          <p className="text-2xl font-bold text-blue-600">{formatRupiah(data.totalNilaiStok)}</p>
          <p className="text-xs text-gray-400 mt-1">({formatMonthName(data.bulan, data.tahun)})</p>
        </div>
      </div>

      {/* Jenis Summary Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden mb-6">
        <div className="px-6 py-4 border-b flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h2 className="text-lg font-semibold text-gray-800">Ringkasan per Jenis</h2>
          <SearchInput
            placeholder="Cari jenis..."
            value={searchJenis}
            onChange={setSearchJenis}
            debounceMs={300}
            className="w-full sm:w-64"
          />
        </div>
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
                  Total Nilai Stok
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredJenisSummary.map((jenis) => (
                <tr key={jenis.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <Link
                      to={`/barang?jenisId=${jenis.id}`}
                      className="text-blue-600 hover:text-blue-800 font-medium"
                    >
                      {jenis.nama}
                    </Link>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-gray-500">
                    {jenis.jumlahItem} item
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right font-medium text-gray-800">
                    {formatRupiah(jenis.totalNilaiStok)}
                  </td>
                </tr>
              ))}
              {filteredJenisSummary.length === 0 && searchJenis && (
                <tr>
                  <td colSpan={3}>
                    <EmptyState message={`Tidak ditemukan jenis dengan nama '${searchJenis}'`} />
                  </td>
                </tr>
              )}
              {filteredJenisSummary.length === 0 && !searchJenis && (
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

      {/* Store Summary Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="px-6 py-4 border-b flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h2 className="text-lg font-semibold text-gray-800">Ringkasan per Toko</h2>
          <SearchInput
            placeholder="Cari toko..."
            value={searchToko}
            onChange={setSearchToko}
            debounceMs={300}
            className="w-full sm:w-64"
          />
        </div>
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
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Jumlah Item
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Total Nilai Stok
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredStoreSummary.map((store) => (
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
                  <td className="px-6 py-4 whitespace-nowrap text-right text-gray-500">
                    {store.jumlahItem} item
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right font-medium text-gray-800">
                    {formatRupiah(store.totalNilaiStok)}
                  </td>
                </tr>
              ))}
              {filteredStoreSummary.length === 0 && searchToko && (
                <tr>
                  <td colSpan={4}>
                    <EmptyState message={`Tidak ditemukan toko dengan nama '${searchToko}'`} />
                  </td>
                </tr>
              )}
              {filteredStoreSummary.length === 0 && !searchToko && (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-gray-500">
                    Belum ada toko terdaftar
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