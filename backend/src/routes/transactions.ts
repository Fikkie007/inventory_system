import { Router, Request, Response } from 'express'
import prisma from '../lib/prisma'
import { getSisaStok } from '../lib/stok'
import { catchAsync, AppError } from '../middleware/errorHandler'
import { TransactionType } from '@prisma/client'

const router = Router()

/**
 * Helper untuk mendapatkan bulan dan tahun dari tanggal
 */
function getMonthYearFromDate(date: Date): { bulan: number; tahun: number } {
  return {
    bulan: date.getMonth() + 1,
    tahun: date.getFullYear(),
  }
}

// GET /api/transactions — List transaksi (filter: storeId, itemId, type, bulan, tahun, startDate, endDate)
router.get(
  '/',
  catchAsync(async (req: Request, res: Response) => {
    const { storeId, itemId, type, startDate, endDate, bulan, tahun } = req.query

    // Build filter object
    const where: any = {}

    if (storeId && typeof storeId === 'string') {
      where.storeId = storeId
    }

    if (itemId && typeof itemId === 'string') {
      where.itemId = itemId
    }

    if (type && typeof type === 'string') {
      const validTypes = ['MASUK', 'KELUAR', 'REJECT']
      if (!validTypes.includes(type)) {
        throw new AppError('Type harus salah satu dari: MASUK, KELUAR, REJECT', 400)
      }
      where.type = type as TransactionType
    }

    // Filter by bulan dan tahun (periode bulan)
    if (bulan && tahun) {
      const bulanNum = parseInt(bulan as string)
      const tahunNum = parseInt(tahun as string)

      if (bulanNum < 1 || bulanNum > 12) {
        throw new AppError('Bulan harus antara 1-12', 400)
      }

      const start = new Date(tahunNum, bulanNum - 1, 1) // awal bulan
      const end = new Date(tahunNum, bulanNum, 1) // awal bulan berikutnya

      where.tanggal = { gte: start, lt: end }
    } else if (!bulan && !tahun) {
      // Jika tidak ada filter bulan/tahun, gunakan startDate/endDate jika ada
      if (startDate && typeof startDate === 'string') {
        where.tanggal = { ...where.tanggal, gte: new Date(startDate) }
      }

      if (endDate && typeof endDate === 'string') {
        where.tanggal = { ...where.tanggal, lte: new Date(endDate) }
      }
    }

    const transactions = await prisma.transaction.findMany({
      where,
      include: {
        item: { select: { id: true, nama: true, satuan: true } },
        store: { select: { id: true, nama: true } },
      },
      orderBy: { tanggal: 'desc' },
    })

    // Convert Decimal to number
    const transactionsWithNumber = transactions.map((tx) => ({
      ...tx,
      hargaSatuan: Number(tx.hargaSatuan),
      totalHarga: Number(tx.totalHarga),
    }))

    res.json({
      data: transactionsWithNumber,
      message: 'Daftar transaksi berhasil dimuat',
      error: null,
    })
  })
)

// GET /api/transactions/:id — Detail transaksi
router.get(
  '/:id',
  catchAsync(async (req: Request, res: Response) => {
    const { id } = req.params

    const transaction = await prisma.transaction.findUnique({
      where: { id },
      include: {
        item: { select: { id: true, nama: true, satuan: true } },
        store: { select: { id: true, nama: true } },
      },
    })

    if (!transaction) {
      throw new AppError('Transaksi tidak ditemukan', 404)
    }

    res.json({
      data: {
        ...transaction,
        hargaSatuan: Number(transaction.hargaSatuan),
        totalHarga: Number(transaction.totalHarga),
      },
      message: 'Detail transaksi berhasil dimuat',
      error: null,
    })
  })
)

// POST /api/transactions — Catat transaksi baru
router.post(
  '/',
  catchAsync(async (req: Request, res: Response) => {
    const { itemId, storeId, type, jumlah, keterangan, tanggal } = req.body

    // Validasi input wajib
    if (!itemId) {
      throw new AppError('Item wajib dipilih', 400)
    }

    if (!storeId) {
      throw new AppError('Toko wajib dipilih', 400)
    }

    if (!type) {
      throw new AppError('Type transaksi wajib dipilih', 400)
    }

    const validTypes = ['MASUK', 'KELUAR', 'REJECT']
    if (!validTypes.includes(type)) {
      throw new AppError('Type harus salah satu dari: MASUK, KELUAR, REJECT', 400)
    }

    if (!jumlah || jumlah <= 0) {
      throw new AppError('Jumlah harus lebih dari 0', 400)
    }

    // Validasi item dan toko exists
    const item = await prisma.item.findUnique({ where: { id: itemId } })
    if (!item) {
      throw new AppError('Item tidak ditemukan', 404)
    }

    const store = await prisma.store.findUnique({ where: { id: storeId } })
    if (!store) {
      throw new AppError('Toko tidak ditemukan', 404)
    }

    // Tentukan tanggal transaksi
    const txTanggal = tanggal ? new Date(tanggal) : new Date()

    // Validasi stok untuk KELUAR dan REJECT menggunakan bulan dari tanggal transaksi
    if (type === 'KELUAR' || type === 'REJECT') {
      const { bulan, tahun } = getMonthYearFromDate(txTanggal)
      const sisaStok = await getSisaStok(itemId, storeId, bulan, tahun)
      if (jumlah > sisaStok) {
        throw new AppError(
          `Stok tidak cukup di bulan ${bulan}/${tahun}. Sisa stok: ${sisaStok} ${item.satuan}`,
          400
        )
      }
    }

    // Hitung totalHarga menggunakan harga dari item
    const hargaSatuan = Number(item.hargaSatuan)
    const totalHarga = jumlah * hargaSatuan

    const transaction = await prisma.transaction.create({
      data: {
        itemId,
        storeId,
        type: type as TransactionType,
        jumlah,
        hargaSatuan,
        totalHarga,
        keterangan: keterangan?.trim() ?? null,
        tanggal: txTanggal,
      },
      include: {
        item: { select: { id: true, nama: true, satuan: true } },
        store: { select: { id: true, nama: true } },
      },
    })

    res.status(201).json({
      data: {
        ...transaction,
        hargaSatuan: Number(transaction.hargaSatuan),
        totalHarga: Number(transaction.totalHarga),
      },
      message: 'Transaksi berhasil disimpan',
      error: null,
    })
  })
)

// GET /api/transactions/stok/:storeId/:itemId — Get sisa stok for specific item-store (with month/year filter)
router.get(
  '/stok/:storeId/:itemId',
  catchAsync(async (req: Request, res: Response) => {
    const { storeId, itemId } = req.params
    const { bulan, tahun } = req.query

    const item = await prisma.item.findUnique({ where: { id: itemId } })
    if (!item) {
      throw new AppError('Item tidak ditemukan', 404)
    }

    const store = await prisma.store.findUnique({ where: { id: storeId } })
    if (!store) {
      throw new AppError('Toko tidak ditemukan', 404)
    }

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

    const sisaStok = await getSisaStok(itemId, storeId, targetBulan, targetTahun)

    // Determine the period being queried
    const now = new Date()
    const queriedBulan = targetBulan ?? now.getMonth() + 1
    const queriedTahun = targetTahun ?? now.getFullYear()

    res.json({
      data: {
        itemId,
        itemNama: item.nama,
        storeId,
        storeNama: store.nama,
        sisaStok,
        satuan: item.satuan,
        bulan: queriedBulan,
        tahun: queriedTahun,
      },
      message: 'Sisa stok berhasil dimuat',
      error: null,
    })
  })
)

export default router