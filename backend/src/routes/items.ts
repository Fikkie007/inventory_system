import { Router, Request, Response } from 'express'
import prisma from '../lib/prisma'
import { catchAsync, AppError } from '../middleware/errorHandler'

const router = Router()

// GET /api/items — List semua item with search, filter, pagination
router.get(
  '/',
  catchAsync(async (req: Request, res: Response) => {
    const { q, jenisId, page = '1', limit = '50' } = req.query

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
    if (jenisId) {
      where.jenisId = jenisId as string
    }

    // Get total count for pagination
    const total = await prisma.item.count({ where })
    const totalPages = Math.ceil(total / limitNum)

    const items = await prisma.item.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limitNum,
      include: {
        jenis: true,
      },
    })

    // Convert Decimal to number for JSON response
    const itemsWithNumber = items.map((item) => ({
      ...item,
      hargaSatuan: Number(item.hargaSatuan),
      jenis: item.jenis ? {
        id: item.jenis.id,
        nama: item.jenis.nama,
        createdAt: item.jenis.createdAt,
      } : null,
    }))

    res.json({
      data: itemsWithNumber,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages,
      },
      message: 'Daftar item berhasil dimuat',
      error: null,
    })
  })
)

// GET /api/items/:id — Detail item with jenis relation
router.get(
  '/:id',
  catchAsync(async (req: Request, res: Response) => {
    const { id } = req.params

    const item = await prisma.item.findUnique({
      where: { id },
      include: {
        jenis: true,
      },
    })

    if (!item) {
      throw new AppError('Item tidak ditemukan', 404)
    }

    res.json({
      data: {
        ...item,
        hargaSatuan: Number(item.hargaSatuan),
        jenis: item.jenis ? {
          id: item.jenis.id,
          nama: item.jenis.nama,
          createdAt: item.jenis.createdAt,
        } : null,
      },
      message: 'Detail item berhasil dimuat',
      error: null,
    })
  })
)

// POST /api/items — Tambah item baru
router.post(
  '/',
  catchAsync(async (req: Request, res: Response) => {
    const { nama, satuan, hargaSatuan, keterangan, jenisId } = req.body

    if (!nama || nama.trim() === '') {
      throw new AppError('Nama item wajib diisi', 400)
    }

    if (!satuan || satuan.trim() === '') {
      throw new AppError('Satuan wajib diisi', 400)
    }

    if (hargaSatuan === undefined || hargaSatuan === null) {
      throw new AppError('Harga satuan wajib diisi', 400)
    }

    if (hargaSatuan < 0) {
      throw new AppError('Harga satuan tidak boleh minus', 400)
    }

    // Validate jenisId if provided
    if (jenisId) {
      const jenis = await prisma.jenisItem.findUnique({ where: { id: jenisId } })
      if (!jenis) {
        throw new AppError('Jenis tidak ditemukan', 404)
      }
    }

    const item = await prisma.item.create({
      data: {
        nama: nama.trim(),
        satuan: satuan.trim(),
        hargaSatuan: hargaSatuan,
        keterangan: keterangan?.trim() ?? null,
        jenisId: jenisId ?? null,
      },
      include: {
        jenis: true,
      },
    })

    res.status(201).json({
      data: {
        ...item,
        hargaSatuan: Number(item.hargaSatuan),
        jenis: item.jenis ? {
          id: item.jenis.id,
          nama: item.jenis.nama,
          createdAt: item.jenis.createdAt,
        } : null,
      },
      message: 'Item berhasil ditambahkan',
      error: null,
    })
  })
)

// PUT /api/items/:id — Update data item termasuk harga dan jenis
router.put(
  '/:id',
  catchAsync(async (req: Request, res: Response) => {
    const { id } = req.params
    const { nama, satuan, hargaSatuan, keterangan, jenisId } = req.body

    if (!nama || nama.trim() === '') {
      throw new AppError('Nama item wajib diisi', 400)
    }

    if (!satuan || satuan.trim() === '') {
      throw new AppError('Satuan wajib diisi', 400)
    }

    if (hargaSatuan === undefined || hargaSatuan === null) {
      throw new AppError('Harga satuan wajib diisi', 400)
    }

    if (hargaSatuan < 0) {
      throw new AppError('Harga satuan tidak boleh minus', 400)
    }

    const existing = await prisma.item.findUnique({ where: { id } })
    if (!existing) {
      throw new AppError('Item tidak ditemukan', 404)
    }

    // Validate jenisId if provided
    if (jenisId) {
      const jenis = await prisma.jenisItem.findUnique({ where: { id: jenisId } })
      if (!jenis) {
        throw new AppError('Jenis tidak ditemukan', 404)
      }
    }

    const item = await prisma.item.update({
      where: { id },
      data: {
        nama: nama.trim(),
        satuan: satuan.trim(),
        hargaSatuan: hargaSatuan,
        keterangan: keterangan?.trim() ?? null,
        jenisId: jenisId ?? null,
      },
      include: {
        jenis: true,
      },
    })

    res.json({
      data: {
        ...item,
        hargaSatuan: Number(item.hargaSatuan),
        jenis: item.jenis ? {
          id: item.jenis.id,
          nama: item.jenis.nama,
          createdAt: item.jenis.createdAt,
        } : null,
      },
      message: 'Item berhasil diupdate',
      error: null,
    })
  })
)

export default router