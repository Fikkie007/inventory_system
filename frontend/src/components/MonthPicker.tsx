import { useMemo } from 'react'

interface MonthPickerProps {
  bulan: number
  tahun: number
  onChange: (bulan: number, tahun: number) => void
  className?: string
}

const BULAN_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
]

export default function MonthPicker({ bulan, tahun, onChange, className = '' }: MonthPickerProps) {
  // Generate 12 bulan terakhir sebagai opsi
  const options = useMemo(() => {
    const now = new Date()
    const currentMonth = now.getMonth() + 1
    const currentYear = now.getFullYear()
    const result = []

    for (let i = 0; i < 12; i++) {
      let m = currentMonth - i
      let y = currentYear

      if (m <= 0) {
        m += 12
        y -= 1
      }

      result.push({
        bulan: m,
        tahun: y,
        label: `${BULAN_NAMES[m - 1]} ${y}`,
      })
    }

    return result
  }, [])

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selected = options.find((opt) => opt.label === e.target.value)
    if (selected) {
      onChange(selected.bulan, selected.tahun)
    }
  }

  const currentLabel = `${BULAN_NAMES[bulan - 1]} ${tahun}`

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <label className="text-sm text-gray-600">Periode:</label>
      <select
        value={currentLabel}
        onChange={handleChange}
        className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
      >
        {options.map((opt) => (
          <option key={`${opt.bulan}-${opt.tahun}`} value={opt.label}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  )
}