import { Router, Request, Response } from 'express'
import prisma from '../lib/prisma'
import { getSisaStokByStore } from '../lib/stok'
import { catchAsync, AppError } from '../middleware/errorHandler'

const router = Router()

/**
 * Helper untuk mendapatkan bulan dan tahun default (bulan ini)
 */
function getDefaultMonthYear() {
  const now = new Date()
  return { bulan: now.getMonth() + 1, tahun: now.getFullYear() }
}

// GET /api/stores — List semua toko with search and pagination
router.get(
  '/',
  catchAsync(async (req: Request, res: Response) => {
    const { q, page = '1', limit = '50' } = req.query

    const pageNum = parseInt(page as string) || 1
    const limitNum = parseInt(limit as string) || 50
    const skip = (pageNum - 1) * limitNum

    // Build where clause
    const where: any = {}
    if (q && (q as string).trim()) {
      where.nama = {
        contains: (q as string).trim(),
        mode: 'insensitive',
      }
    }

    // Get total count for pagination
    const total = await prisma.store.count({ where })
    const totalPages = Math.ceil(total / limitNum)

    const stores = await prisma.store.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limitNum,
    })

    res.json({
      data: stores,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages,
      },
      message: 'Daftar toko berhasil dimuat',
      error: null,
    })
  })
)

// GET /api/stores/:id — Detail toko + ringkasan stok semua item di toko ini (with month/year filter)
router.get(
  '/:id',
  catchAsync(async (req: Request, res: Response) => {
    const { id } = req.params
    const { bulan, tahun } = req.query

    const store = await prisma.store.findUnique({
      where: { id },
    })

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

    // Get all items with their stock in this store for the specified period
    const items = await prisma.item.findMany()
    const sisaStokMap = await getSisaStokByStore(id, targetBulan, targetTahun)

    const stokDetail = items.map((item) => {
      const sisa = sisaStokMap.get(item.id) ?? 0
      return {
        itemId: item.id,
        itemNama: item.nama,
        satuan: item.satuan,
        hargaSatuan: Number(item.hargaSatuan),
        sisaStok: sisa,
        nilaiStok: sisa * Number(item.hargaSatuan),
      }
    })

    // Calculate total nilai stok for this store
    const totalNilaiStok = stokDetail.reduce((sum, item) => sum + item.nilaiStok, 0)

    // Determine the period being queried
    const queriedBulan = targetBulan ?? getDefaultMonthYear().bulan
    const queriedTahun = targetTahun ?? getDefaultMonthYear().tahun

    res.json({
      data: {
        store,
        stok: stokDetail,
        totalNilaiStok,
        bulan: queriedBulan,
        tahun: queriedTahun,
      },
      message: 'Detail toko berhasil dimuat',
      error: null,
    })
  })
)

// POST /api/stores — Tambah toko baru
router.post(
  '/',
  catchAsync(async (req: Request, res: Response) => {
    const { nama, alamat, keterangan } = req.body

    if (!nama || nama.trim() === '') {
      throw new AppError('Nama toko wajib diisi', 400)
    }

    const store = await prisma.store.create({
      data: {
        nama: nama.trim(),
        alamat: alamat?.trim() ?? null,
        keterangan: keterangan?.trim() ?? null,
      },
    })

    res.status(201).json({
      data: store,
      message: 'Toko berhasil ditambahkan',
      error: null,
    })
  })
)

// PUT /api/stores/:id — Update data toko
router.put(
  '/:id',
  catchAsync(async (req: Request, res: Response) => {
    const { id } = req.params
    const { nama, alamat, keterangan } = req.body

    if (!nama || nama.trim() === '') {
      throw new AppError('Nama toko wajib diisi', 400)
    }

    const existing = await prisma.store.findUnique({ where: { id } })
    if (!existing) {
      throw new AppError('Toko tidak ditemukan', 404)
    }

    const store = await prisma.store.update({
      where: { id },
      data: {
        nama: nama.trim(),
        alamat: alamat?.trim() ?? null,
        keterangan: keterangan?.trim() ?? null,
      },
    })

    res.json({
      data: store,
      message: 'Toko berhasil diupdate',
      error: null,
    })
  })
)

export default router