import { useEffect, useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { dashboardApi, formatRupiah, getCurrentMonthYear, formatMonthName, type DashboardStok } from '../lib/api'
import SearchInput from '../components/SearchInput'
import EmptyState from '../components/EmptyState'
import MonthPicker from '../components/MonthPicker'

export default function Stok() {
  const [data, setData] = useState<DashboardStok | null>(null)
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [bulan, setBulan] = useState(getCurrentMonthYear().bulan)
  const [tahun, setTahun] = useState(getCurrentMonthYear().tahun)

  useEffect(() => {
    loadStok()
  }, [bulan, tahun])

  async function loadStok() {
    setLoading(true)
    try {
      const res = await dashboardApi.stok({ bulan, tahun })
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

  // Derived state: filtered matrix
  const filteredMatrix = useMemo(() => {
    if (!data) return []
    if (!searchQuery.trim()) return data.matrix
    return data.matrix.filter((row) =>
      row.itemNama.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (row.jenisNama?.toLowerCase().includes(searchQuery.toLowerCase()))
    )
  }, [data, searchQuery])

  function getStokClass(sisaStok: number): string {
    if (sisaStok === 0) return 'bg-red-50 text-red-700 font-medium'
    if (sisaStok <= 10) return 'bg-yellow-50 text-yellow-700'
    return ''
  }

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
        <p className="text-gray-500">Gagal memuat data stok</p>
        <button
          onClick={loadStok}
          className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          Coba Lagi
        </button>
      </div>
    )
  }

  const { stores } = data

  return (
    <div>
      {/* Header dengan MonthPicker */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Ringkasan Stok</h1>
          <p className="text-sm text-gray-500 mt-1">
            Menampilkan data: {formatMonthName(data.bulan, data.tahun)}
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <MonthPicker
            bulan={bulan}
            tahun={tahun}
            onChange={handleMonthChange}
          />
          <SearchInput
            placeholder="Cari item..."
            value={searchQuery}
            onChange={setSearchQuery}
            debounceMs={300}
            className="w-full sm:w-64"
          />
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 mb-4 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-red-50 border border-red-200"></div>
          <span className="text-gray-600">Stok Habis (0)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-yellow-50 border border-yellow-200"></div>
          <span className="text-gray-600">Stok Rendah (1-10)</span>
        </div>
      </div>

      {/* Matrix Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider sticky left-0 bg-gray-50 z-10">
                  Item
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Satuan
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Harga Satuan
                </th>
                {stores.map((store) => (
                  <th
                    key={store.id}
                    className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[100px]"
                  >
                    <Link
                      to={`/toko/${store.id}`}
                      className="text-blue-600 hover:text-blue-800 hover:underline"
                    >
                      {store.nama}
                    </Link>
                  </th>
                ))}
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider bg-gray-100">
                  Total Stok
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider bg-gray-100">
                  Total Nilai
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredMatrix.map((row) => {
                const itemId = row.itemId
                return (
                  <tr key={itemId} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap font-medium text-gray-800 sticky left-0 bg-white z-10">
                      {row.itemNama}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-gray-500">{row.satuan}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-gray-500">
                      {formatRupiah(row.hargaSatuan)}
                    </td>
                    {stores.map((store) => {
                      const stokKey = `stok_${store.id}`
                      const stokValue = row[stokKey] as number
                      return (
                        <td
                          key={store.id}
                          className={`px-6 py-4 whitespace-nowrap text-center ${getStokClass(stokValue)}`}
                        >
                          {stokValue}
                        </td>
                      )
                    })}
                    <td className="px-6 py-4 whitespace-nowrap text-right font-medium text-gray-800 bg-gray-50">
                      {row.totalStok}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right font-medium text-blue-600 bg-gray-50">
                      {formatRupiah(row.totalNilai)}
                    </td>
                  </tr>
                )
              })}
              {filteredMatrix.length === 0 && searchQuery && (
                <tr>
                  <td colSpan={5 + stores.length}>
                    <EmptyState message={`Tidak ditemukan item dengan nama '${searchQuery}'`} />
                  </td>
                </tr>
              )}
              {filteredMatrix.length === 0 && !searchQuery && (
                <tr>
                  <td colSpan={5 + stores.length} className="px-6 py-12 text-center text-gray-500">
                    Belum ada data stok pada periode {formatMonthName(data.bulan, data.tahun)}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Summary per Store */}
      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {stores.map((store) => {
          const storeTotal = filteredMatrix.reduce((sum, row) => {
            const nilaiKey = `nilai_${store.id}`
            return sum + (row[nilaiKey] as number)
          }, 0)

          return (
            <div key={store.id} className="bg-white rounded-lg shadow p-4">
              <Link
                to={`/toko/${store.id}`}
                className="text-blue-600 hover:text-blue-800 font-medium"
              >
                {store.nama}
              </Link>
              <p className="text-2xl font-bold text-gray-800 mt-2">
                {formatRupiah(storeTotal)}
              </p>
              <p className="text-sm text-gray-500">Total Nilai Stok ({formatMonthName(data.bulan, data.tahun)})</p>
            </div>
          )
        })}
      </div>
    </div>
  )
}