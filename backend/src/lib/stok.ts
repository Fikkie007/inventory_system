import prisma from './prisma'
import { TransactionType } from '@prisma/client'

/**
 * Helper function untuk mendapatkan rentang tanggal bulan
 */
function getMonthRange(bulan: number, tahun: number) {
  const start = new Date(tahun, bulan - 1, 1) // awal bulan (hari 1)
  const end = new Date(tahun, bulan, 1) // awal bulan berikutnya
  return { start, end }
}

/**
 * Hitung sisa stok per kombinasi (itemId, storeId) dalam periode bulan tertentu
 * Rumus: SUM(MASUK) - SUM(KELUAR) - SUM(REJECT)
 * @param bulan - Bulan (1-12), default bulan saat ini
 * @param tahun - Tahun, default tahun saat ini
 */
export async function getSisaStok(
  itemId: string,
  storeId: string,
  bulan?: number,
  tahun?: number
): Promise<number> {
  // Default: bulan dan tahun saat ini
  const now = new Date()
  const targetBulan = bulan ?? now.getMonth() + 1
  const targetTahun = tahun ?? now.getFullYear()

  const { start, end } = getMonthRange(targetBulan, targetTahun)

  const where = {
    itemId,
    storeId,
    tanggal: { gte: start, lt: end },
  }

  const [masuk, keluar, reject] = await Promise.all([
    prisma.transaction.aggregate({
      where: { ...where, type: TransactionType.MASUK },
      _sum: { jumlah: true },
    }),
    prisma.transaction.aggregate({
      where: { ...where, type: TransactionType.KELUAR },
      _sum: { jumlah: true },
    }),
    prisma.transaction.aggregate({
      where: { ...where, type: TransactionType.REJECT },
      _sum: { jumlah: true },
    }),
  ])

  return (masuk._sum.jumlah ?? 0) - (keluar._sum.jumlah ?? 0) - (reject._sum.jumlah ?? 0)
}

/**
 * Hitung sisa stok untuk semua item di satu toko dalam periode bulan tertentu
 * Return: Map<itemId, sisaStok>
 * @param bulan - Bulan (1-12), default bulan saat ini
 * @param tahun - Tahun, default tahun saat ini
 */
export async function getSisaStokByStore(
  storeId: string,
  bulan?: number,
  tahun?: number
): Promise<Map<string, number>> {
  const items = await prisma.item.findMany()
  const result = new Map<string, number>()

  for (const item of items) {
    const sisa = await getSisaStok(item.id, storeId, bulan, tahun)
    result.set(item.id, sisa)
  }

  return result
}

/**
 * Hitung sisa stok untuk semua kombinasi (itemId, storeId) dalam periode bulan tertentu
 * Return: Array of { itemId, itemNama, storeId, storeNama, sisaStok, nilaiStok }
 * @param bulan - Bulan (1-12), default bulan saat ini
 * @param tahun - Tahun, default tahun saat ini
 */
export async function getAllSisaStok(
  bulan?: number,
  tahun?: number
): Promise<
  Array<{
    itemId: string
    itemNama: string
    satuan: string
    hargaSatuan: number
    storeId: string
    storeNama: string
    sisaStok: number
    nilaiStok: number
  }>
> {
  // Default: bulan dan tahun saat ini
  const now = new Date()
  const targetBulan = bulan ?? now.getMonth() + 1
  const targetTahun = tahun ?? now.getFullYear()

  const items = await prisma.item.findMany()
  const stores = await prisma.store.findMany()
  const result = []

  for (const store of stores) {
    for (const item of items) {
      const sisa = await getSisaStok(item.id, store.id, targetBulan, targetTahun)
      const harga = Number(item.hargaSatuan)
      result.push({
        itemId: item.id,
        itemNama: item.nama,
        satuan: item.satuan,
        hargaSatuan: harga,
        storeId: store.id,
        storeNama: store.nama,
        sisaStok: sisa,
        nilaiStok: sisa * harga,
      })
    }
  }

  return result
}

/**
 * Hitung total nilai stok keseluruhan (semua toko, semua item) dalam periode bulan tertentu
 * @param bulan - Bulan (1-12), default bulan saat ini
 * @param tahun - Tahun, default tahun saat ini
 */
export async function getTotalNilaiStok(bulan?: number, tahun?: number): Promise<number> {
  const allStok = await getAllSisaStok(bulan, tahun)
  return allStok.reduce((sum, row) => sum + row.nilaiStok, 0)
}