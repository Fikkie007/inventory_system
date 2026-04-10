import axios, { AxiosError } from 'axios'
import type { AxiosResponse } from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3001/api',
  headers: {
    'Content-Type': 'application/json',
  },
})

// Response type wrapper
export interface ApiResponse<T> {
  data: T
  message?: string
  error?: string | null
}

// Paginated response type
export interface PaginatedResponse<T> {
  data: T[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
  message?: string
  error?: string | null
}

// Error handler
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiResponse<null>>) => {
    const message = error.response?.data?.error || error.message || 'Terjadi kesalahan'
    return Promise.reject(new Error(message))
  }
)

// ===== JENIS ITEM API =====
export const jenisApi = {
  list: (): Promise<AxiosResponse<ApiResponse<JenisItem[]>>> => api.get('/jenis'),
  get: (id: string): Promise<AxiosResponse<ApiResponse<JenisItem>>> => api.get(`/jenis/${id}`),
  create: (data: CreateJenisInput): Promise<AxiosResponse<ApiResponse<JenisItem>>> => api.post('/jenis', data),
  update: (id: string, data: UpdateJenisInput): Promise<AxiosResponse<ApiResponse<JenisItem>>> => api.put(`/jenis/${id}`, data),
  delete: (id: string): Promise<AxiosResponse<ApiResponse<{ message: string }>>> => api.delete(`/jenis/${id}`),
}

export interface JenisItem {
  id: string
  nama: string
  itemCount: number
  createdAt: string
}

export interface CreateJenisInput {
  nama: string
}

export interface UpdateJenisInput {
  nama: string
}

export interface JenisSummary {
  id: string
  nama: string
  jumlahItem: number
  totalNilaiStok: number
}

// ===== STORE API =====
export const storeApi = {
  list: (params?: { q?: string; page?: number; limit?: number }): Promise<AxiosResponse<ApiResponse<Store[]>>> =>
    api.get('/stores', { params }),
  get: (id: string, params?: { bulan?: number; tahun?: number }): Promise<AxiosResponse<ApiResponse<StoreDetail>>> =>
    api.get(`/stores/${id}`, { params }),
  create: (data: CreateStoreInput): Promise<AxiosResponse<ApiResponse<Store>>> => api.post('/stores', data),
  update: (id: string, data: UpdateStoreInput): Promise<AxiosResponse<ApiResponse<Store>>> => api.put(`/stores/${id}`, data),
}

export interface Store {
  id: string
  nama: string
  alamat: string | null
  keterangan: string | null
  createdAt: string
}

export interface StoreDetail {
  store: Store
  stok: StokItem[]
  totalNilaiStok: number
  bulan: number
  tahun: number
}

export interface StokItem {
  itemId: string
  itemNama: string
  satuan: string
  hargaSatuan: number
  sisaStok: number
  nilaiStok: number
}

export interface CreateStoreInput {
  nama: string
  alamat?: string
  keterangan?: string
}

export interface UpdateStoreInput {
  nama: string
  alamat?: string
  keterangan?: string
}

// ===== ITEM API =====
export const itemApi = {
  list: (params?: { q?: string; jenisId?: string; page?: number; limit?: number }): Promise<AxiosResponse<ApiResponse<Item[]>>> =>
    api.get('/items', { params }),
  get: (id: string): Promise<AxiosResponse<ApiResponse<Item>>> => api.get(`/items/${id}`),
  create: (data: CreateItemInput): Promise<AxiosResponse<ApiResponse<Item>>> => api.post('/items', data),
  update: (id: string, data: UpdateItemInput): Promise<AxiosResponse<ApiResponse<Item>>> => api.put(`/items/${id}`, data),
}

export interface Item {
  id: string
  nama: string
  satuan: string
  hargaSatuan: number
  keterangan: string | null
  createdAt: string
  jenisId: string | null
  jenis: JenisItem | null
}

export interface CreateItemInput {
  nama: string
  satuan: string
  hargaSatuan: number
  keterangan?: string
  jenisId?: string
}

export interface UpdateItemInput {
  nama: string
  satuan: string
  hargaSatuan: number
  keterangan?: string
  jenisId?: string
}

// ===== TRANSACTION API =====
export const transactionApi = {
  list: (filters?: TransactionFilters): Promise<AxiosResponse<ApiResponse<Transaction[]>>> =>
    api.get('/transactions', { params: filters }),
  get: (id: string): Promise<AxiosResponse<ApiResponse<Transaction>>> => api.get(`/transactions/${id}`),
  create: (data: CreateTransactionInput): Promise<AxiosResponse<ApiResponse<Transaction>>> => api.post('/transactions', data),
  getStok: (storeId: string, itemId: string, params?: { bulan?: number; tahun?: number }): Promise<AxiosResponse<ApiResponse<SisaStok>>> =>
    api.get(`/transactions/stok/${storeId}/${itemId}`, { params }),
}

export interface Transaction {
  id: string
  itemId: string
  storeId: string
  type: 'MASUK' | 'KELUAR' | 'REJECT'
  jumlah: number
  hargaSatuan: number
  totalHarga: number
  keterangan: string | null
  tanggal: string
  createdAt: string
  item: { id: string; nama: string; satuan: string }
  store: { id: string; nama: string }
}

export interface TransactionFilters {
  storeId?: string
  itemId?: string
  type?: 'MASUK' | 'KELUAR' | 'REJECT'
  startDate?: string
  endDate?: string
  bulan?: number
  tahun?: number
}

export interface CreateTransactionInput {
  itemId: string
  storeId: string
  type: 'MASUK' | 'KELUAR' | 'REJECT'
  jumlah: number
  keterangan?: string
  tanggal?: string
}

export interface SisaStok {
  itemId: string
  itemNama: string
  storeId: string
  storeNama: string
  sisaStok: number
  satuan: string
  bulan: number
  tahun: number
}

// ===== DASHBOARD API =====
export const dashboardApi = {
  summary: (params?: { bulan?: number; tahun?: number }): Promise<AxiosResponse<ApiResponse<DashboardSummary>>> =>
    api.get('/dashboard/summary', { params }),
  stok: (params?: { bulan?: number; tahun?: number }): Promise<AxiosResponse<ApiResponse<DashboardStok>>> =>
    api.get('/dashboard/stok', { params }),
}

export interface DashboardSummary {
  totalItem: number
  totalToko: number
  totalJenis: number
  totalTransaksi: number
  totalNilaiStok: number
  storeSummary: StoreSummary[]
  jenisSummary: JenisSummary[]
  bulan: number
  tahun: number
}

export interface StoreSummary {
  id: string
  nama: string
  alamat: string | null
  jumlahItem: number
  totalNilaiStok: number
}

export interface DashboardStok {
  matrix: StokMatrixRow[]
  stores: { id: string; nama: string }[]
  raw: StokRaw[]
  bulan: number
  tahun: number
}

export interface StokMatrixRow {
  itemId: string
  itemNama: string
  satuan: string
  hargaSatuan: number
  totalStok: number
  totalNilai: number
  jenisId: string | null
  jenisNama: string | null
  [key: string]: string | number | null
}

export interface StokRaw {
  itemId: string
  itemNama: string
  satuan: string
  hargaSatuan: number
  storeId: string
  storeNama: string
  sisaStok: number
  nilaiStok: number
}

// ===== UTILITY FUNCTIONS =====
export function formatRupiah(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value)
}

export function formatDate(dateString: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(dateString))
}

export function formatDateShort(dateString: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
  }).format(new Date(dateString))
}

// Helper untuk mendapatkan bulan dan tahun saat ini
export function getCurrentMonthYear(): { bulan: number; tahun: number } {
  const now = new Date()
  return { bulan: now.getMonth() + 1, tahun: now.getFullYear() }
}

// Format nama bulan
export function formatMonthName(bulan: number, tahun: number): string {
  const bulanNames = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ]
  return `${bulanNames[bulan - 1]} ${tahun}`
}

export default api