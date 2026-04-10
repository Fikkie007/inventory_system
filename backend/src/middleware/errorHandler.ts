import { Request, Response, NextFunction } from 'express'

export class AppError extends Error {
  statusCode: number
  status: 'fail' | 'error'
  data?: Record<string, unknown>

  constructor(message: string, statusCode: number = 400, data?: Record<string, unknown>) {
    super(message)
    this.statusCode = statusCode
    this.status = statusCode >= 400 && statusCode < 500 ? 'fail' : 'error'
    this.data = data
    Error.captureStackTrace(this, this.constructor)
  }
}

export function errorHandler(
  err: AppError | Error,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  console.error('Error:', err)

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      data: err.data ?? null,
      message: err.message,
      error: err.message,
    })
  }

  // Prisma errors
  if (err.constructor.name === 'PrismaClientKnownRequestError') {
    return res.status(404).json({
      data: null,
      message: 'Data tidak ditemukan',
      error: err.message,
    })
  }

  // Unknown error
  return res.status(500).json({
    data: null,
    message: 'Terjadi kesalahan di server',
    error: err.message ?? 'Unknown error',
  })
}

export function catchAsync(fn: Function) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next)
  }
}