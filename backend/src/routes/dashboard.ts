import { Router, Request, Response } from 'express'
import prisma from '../lib/prisma'
import { getAllSisaStok, getTotalNilaiStok } from '../lib/stok'
import { catchAsync, AppError } from '../middleware/errorHandler'

const router = Router()

/**
 * Helper untuk mendapatkan bulan dan tahun default (bulan ini)
 */
function getDefaultMonthYear() {
  const now = new Date()
  return { bulan: now.getMonth() + 1, tahun: now.getFullYear() }
}

// GET /api/dashboard/summary — Ringkasan global: total item, total toko, total nilai stok, jenis summary (with month/year filter)
router.get(
  '/summary',
  catchAsync(async (req: Request, res: Response) => {
    const { bulan, tahun } = req.query

    // Parse bulan and tahun, default to current month/year
    let targetBulan: number | undefined
    let targetTahun: number | undefined

    if (bulan && tahun) {
      targetBulan = parseInt(bulan as string)
      targetTahun = parseInt(tahun as string)

      if (targetBulan < 1 || targetBulan > 12) {
        throw new AppError('Bulan harus antara 1-12', 400)
      }
    }

    const totalItem = await prisma.item.count()
    const totalToko = await prisma.store.count()
    const totalJenis = await prisma.jenisItem.count()

    // Get total transactions count for the period
    const { start, end } = getMonthRange(
      targetBulan ?? getDefaultMonthYear().bulan,
      targetTahun ?? getDefaultMonthYear().tahun
    )
    const totalTransaksi = await prisma.transaction.count({
      where: { tanggal: { gte: start, lt: end } },
    })

    const totalNilaiStok = await getTotalNilaiStok(targetBulan, targetTahun)

    // Get summary per store for the period
    const stores = await prisma.store.findMany()
    const allStok = await getAllSisaStok(targetBulan, targetTahun)
    const storeSummary = []

    for (const store of stores) {
      const storeStok = allStok.filter((row) => row.storeId === store.id)
      const totalNilaiStore = storeStok.reduce((sum, row) => sum + row.nilaiStok, 0)

      storeSummary.push({
        id: store.id,
        nama: store.nama,
        alamat: store.alamat,
        jumlahItem: storeStok.filter((row) => row.sisaStok > 0).length,
        totalNilaiStok: totalNilaiStore,
      })
    }

    // Get summary per jenis for the period
    const jenisItems = await prisma.jenisItem.findMany({
      include: {
        items: true,
      },
    })

    const jenisSummary = []

    for (const jenis of jenisItems) {
      // Get items with this jenisId
      const itemsWithJenis = await prisma.item.findMany({
        where: { jenisId: jenis.id },
      })

      // Calculate total nilai stok for items in this jenis
      let totalNilaiJenis = 0
      for (const item of itemsWithJenis) {
        const itemStok = allStok.filter((row) => row.itemId === item.id)
        totalNilaiJenis += itemStok.reduce((sum, row) => sum + row.nilaiStok, 0)
      }

      jenisSummary.push({
        id: jenis.id,
        nama: jenis.nama,
        jumlahItem: itemsWithJenis.length,
        totalNilaiStok: totalNilaiJenis,
      })
    }

    // Determine the period being queried
    const queriedBulan = targetBulan ?? getDefaultMonthYear().bulan
    const queriedTahun = targetTahun ?? getDefaultMonthYear().tahun

    res.json({
      data: {
        totalItem,
        totalToko,
        totalJenis,
        totalTransaksi,
        totalNilaiStok,
        storeSummary,
        jenisSummary,
        bulan: queriedBulan,
        tahun: queriedTahun,
      },
      message: 'Ringkasan dashboard berhasil dimuat',
      error: null,
    })
  })
)

/**
 * Helper function untuk mendapatkan rentang tanggal bulan
 */
function getMonthRange(bulan: number, tahun: number) {
  const start = new Date(tahun, bulan - 1, 1) // awal bulan (hari 1)
  const end = new Date(tahun, bulan, 1) // awal bulan berikutnya
  return { start, end }
}

// GET /api/dashboard/stok — Sisa stok semua item di semua toko (matrix itemId × storeId) (with month/year filter)
router.get(
  '/stok',
  catchAsync(async (req: Request, res: Response) => {
    const { bulan, tahun } = req.query

    // Parse bulan and tahun, default to current month/year
    let targetBulan: number | undefined
    let targetTahun: number | undefined

    if (bulan && tahun) {
      targetBulan = parseInt(bulan as string)
      targetTahun = parseInt(tahun as string)

      if (targetBulan < 1 || targetBulan > 12) {
        throw new AppError('Bulan harus antara 1-12', 400)
      }
    }

    const allStok = await getAllSisaStok(targetBulan, targetTahun)

    // Group by item for matrix format
    const items = await prisma.item.findMany({
      include: {
        jenis: true,
      },
    })
    const stores = await prisma.store.findMany()

    // Build matrix: rows = items, columns = stores
    const matrix = items.map((item) => {
      const row: any = {
        itemId: item.id,
        itemNama: item.nama,
        satuan: item.satuan,
        hargaSatuan: Number(item.hargaSatuan),
        jenisId: item.jenisId,
        jenisNama: item.jenis?.nama ?? null,
      }

      for (const store of stores) {
        const stok = allStok.find(
          (s) => s.itemId === item.id && s.storeId === store.id
        )
        row[`stok_${store.id}`] = stok?.sisaStok ?? 0
        row[`nilai_${store.id}`] = stok?.nilaiStok ?? 0
      }

      // Calculate total stok and nilai across all stores
      const itemStok = allStok.filter((s) => s.itemId === item.id)
      row.totalStok = itemStok.reduce((sum, s) => sum + s.sisaStok, 0)
      row.totalNilai = itemStok.reduce((sum, s) => sum + s.nilaiStok, 0)

      return row
    })

    // Include store info for column headers
    const storeInfo = stores.map((store) => ({
      id: store.id,
      nama: store.nama,
    }))

    // Determine the period being queried
    const queriedBulan = targetBulan ?? getDefaultMonthYear().bulan
    const queriedTahun = targetTahun ?? getDefaultMonthYear().tahun

    res.json({
      data: {
        matrix,
        stores: storeInfo,
        raw: allStok,
        bulan: queriedBulan,
        tahun: queriedTahun,
      },
      message: 'Matrix stok berhasil dimuat',
      error: null,
    })
  })
)

export default router