import { Router, Request, Response } from 'express'
import prisma from '../lib/prisma'
import { catchAsync, AppError } from '../middleware/errorHandler'

const router = Router()

// GET /api/jenis — List semua jenis (orderBy nama asc) with itemCount
router.get(
  '/',
  catchAsync(async (_req: Request, res: Response) => {
    const jenisItems = await prisma.jenisItem.findMany({
      orderBy: { nama: 'asc' },
      include: {
        _count: {
          select: { items: true },
        },
      },
    })

    const result = jenisItems.map((jenis) => ({
      id: jenis.id,
      nama: jenis.nama,
      itemCount: jenis._count.items,
      createdAt: jenis.createdAt,
    }))

    res.json({
      data: result,
      message: 'Daftar jenis berhasil dimuat',
      error: null,
    })
  })
)

// GET /api/jenis/:id — Detail satu jenis with itemCount
router.get(
  '/:id',
  catchAsync(async (req: Request, res: Response) => {
    const { id } = req.params

    const jenis = await prisma.jenisItem.findUnique({
      where: { id },
      include: {
        _count: {
          select: { items: true },
        },
      },
    })

    if (!jenis) {
      throw new AppError('Jenis tidak ditemukan', 404)
    }

    res.json({
      data: {
        id: jenis.id,
        nama: jenis.nama,
        itemCount: jenis._count.items,
        createdAt: jenis.createdAt,
      },
      message: 'Detail jenis berhasil dimuat',
      error: null,
    })
  })
)

// POST /api/jenis — Tambah jenis baru
router.post(
  '/',
  catchAsync(async (req: Request, res: Response) => {
    const { nama } = req.body

    if (!nama || nama.trim() === '') {
      throw new AppError('Nama jenis tidak boleh kosong', 400)
    }

    const trimmedNama = nama.trim()

    // Check for case-insensitive uniqueness
    const existing = await prisma.jenisItem.findFirst({
      where: {
        nama: {
          equals: trimmedNama,
          mode: 'insensitive',
        },
      },
    })

    if (existing) {
      throw new AppError(`Jenis '${trimmedNama}' sudah ada`, 409)
    }

    const jenis = await prisma.jenisItem.create({
      data: {
        nama: trimmedNama,
      },
    })

    res.status(201).json({
      data: {
        id: jenis.id,
        nama: jenis.nama,
        itemCount: 0,
        createdAt: jenis.createdAt,
      },
      message: 'Jenis berhasil ditambahkan',
      error: null,
    })
  })
)

// PUT /api/jenis/:id — Update nama jenis
router.put(
  '/:id',
  catchAsync(async (req: Request, res: Response) => {
    const { id } = req.params
    const { nama } = req.body

    if (!nama || nama.trim() === '') {
      throw new AppError('Nama jenis tidak boleh kosong', 400)
    }

    const trimmedNama = nama.trim()

    const existingJenis = await prisma.jenisItem.findUnique({
      where: { id },
      include: {
        _count: {
          select: { items: true },
        },
      },
    })

    if (!existingJenis) {
      throw new AppError('Jenis tidak ditemukan', 404)
    }

    // Check for case-insensitive uniqueness (exclude current jenis)
    const duplicate = await prisma.jenisItem.findFirst({
      where: {
        nama: {
          equals: trimmedNama,
          mode: 'insensitive',
        },
        id: { not: id },
      },
    })

    if (duplicate) {
      throw new AppError(`Jenis '${trimmedNama}' sudah ada`, 409)
    }

    const jenis = await prisma.jenisItem.update({
      where: { id },
      data: {
        nama: trimmedNama,
      },
    })

    res.json({
      data: {
        id: jenis.id,
        nama: jenis.nama,
        itemCount: existingJenis._count.items,
        createdAt: jenis.createdAt,
      },
      message: 'Jenis berhasil diupdate',
      error: null,
    })
  })
)

// DELETE /api/jenis/:id — Hapus jenis
router.delete(
  '/:id',
  catchAsync(async (req: Request, res: Response) => {
    const { id } = req.params

    const jenis = await prisma.jenisItem.findUnique({
      where: { id },
      include: {
        _count: {
          select: { items: true },
        },
      },
    })

    if (!jenis) {
      throw new AppError('Jenis tidak ditemukan', 404)
    }

    if (jenis._count.items > 0) {
      throw new AppError(
        `Jenis '${jenis.nama}' dipakai oleh ${jenis._count.items} item`,
        409,
        { itemCount: jenis._count.items }
      )
    }

    await prisma.jenisItem.delete({
      where: { id },
    })

    res.json({
      data: null,
      message: 'Jenis berhasil dihapus',
      error: null,
    })
  })
)

export default router