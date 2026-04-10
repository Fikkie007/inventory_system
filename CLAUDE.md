# Inventory System — Project Context

## Project
Sistem inventory berbasis web dengan pencatatan stok per toko. Stack: React + Vite (frontend), Express.js + Prisma (backend), PostgreSQL (database).

## Architecture
```
inventory-system/
├── frontend/          # React + Vite + TailwindCSS v4
│   ├── .env           # VITE_API_URL
│   └── src/
│       ├── pages/     # Dashboard, Toko, Barang, Jenis, Transaksi, Stok
│       ├── components/
│       │   ├── Layout.tsx
│       │   ├── ConfirmDialog.tsx
│       │   ├── SearchInput.tsx
│       │   ├── FormSelect.tsx
│       │   ├── EmptyState.tsx
│       │   └── MonthPicker.tsx
│       ├── hooks/
│       │   └── useDebounce.ts
│       └── lib/       # api.ts (axios wrapper)
├── backend/           # Express.js + Prisma
│   ├── .env           # DATABASE_URL, JWT_SECRET, PORT
│   ├── src/
│   │   ├── routes/    # stores.ts, items.ts, jenis.ts, transactions.ts, dashboard.ts
│   │   ├── lib/       # prisma.ts, stok.ts
│   │   └── middleware/ # errorHandler.ts
│   └── prisma/        # schema.prisma, migrations, seed.ts
└── .gitignore
```

## Domain
Setiap **Toko** mencatat stok secara independen. Tidak ada gudang pusat.

Tiga jenis transaksi per toko:
- **MASUK** — barang masuk ke toko
- **KELUAR** — barang keluar dari toko (terjual/dipakai)
- **REJECT** — barang rusak/cacat di toko

**Sisa Stok per Toko** = `SUM(MASUK) - SUM(KELUAR) - SUM(REJECT)` di toko tersebut, per item.

Setiap transaksi selalu terikat ke **satu toko** dan **satu item**.

## Aturan Stok
- Stok dihitung per kombinasi `(itemId, storeId)` — bukan global
- **Stok dihitung per periode bulan** via filter `tanggal`
- Sisa stok tidak boleh minus: validasi di backend sebelum simpan KELUAR/REJECT
- Kalkulasi stok dilakukan di backend, tidak di frontend
- Bulan aktif = bulan saat ini (default), bisa diganti via MonthPicker

## Aturan Periode Bulan
- Tidak ada model Periode terpisah — cukup filter `tanggal` di tabel `Transaction`
- Sisa stok bulan tertentu = `SUM(MASUK) - SUM(KELUAR) - SUM(REJECT)` dalam rentang bulan tersebut per `(itemId, storeId)`
- Bulan aktif = bulan saat ini (default), bisa diganti via filter MonthPicker
- Tidak ada mekanisme "tutup bulan" manual — reset otomatis karena filter per bulan
- Validasi stok untuk KELUAR/REJECT menggunakan bulan dari tanggal transaksi yang diinput

## Aturan Harga
- `hargaSatuan` disimpan di tabel `Item` (harga referensi global, bisa diupdate)
- Setiap transaksi menyimpan snapshot `hargaSatuan` dan `totalHarga = jumlah × hargaSatuan`
- Snapshot tidak berubah meski harga item di-edit kemudian
- Input harga di form menggunakan `react-imask` dengan format Rupiah:
  ```tsx
  import { IMaskInput } from 'react-imask'
  <IMaskInput
    mask={Number}
    thousandsSeparator="."
    radix=","
    prefix="Rp "
    unmask={true}         // value yang dikirim ke state adalah angka bersih
    onAccept={(value) => setHarga(Number(value))}
  />
  ```
- Tampilan harga (read-only): `Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' })`
- Tipe data DB: `Decimal(15, 2)` — jangan pakai `Float` untuk nilai uang

## Dev Commands
```bash
# Backend
cd backend && npm run dev              # start Express (port 3001)
cd backend && npm run seed             # run seed data (2 toko, 3 item, 11 transaksi)
cd backend && npx prisma migrate dev   # run migrations
cd backend && npx prisma studio        # buka DB GUI
cd backend && npx prisma generate      # generate Prisma client

# Frontend
cd frontend && npm run dev             # start Vite (port 5173)
cd frontend && npm run build           # production build

# Database (PostgreSQL lokal, tanpa Docker)
createdb inventory_dev                 # buat DB sekali di awal
# DATABASE_URL di backend/.env: postgresql://postgres:postgres@localhost:5432/inventory_dev
```

## Database Models

### JenisItem
- `id` (cuid), `nama` (unique), `createdAt`
- Relasi ke Item (satu jenis bisa punya banyak item)

### Item
- `id` (cuid), `nama`, `satuan` (pcs/kg/liter/box), `hargaSatuan` (Decimal 15,2), `keterangan`, `createdAt`
- `jenisId` (optional, foreign key ke JenisItem)
- Index: `@@index([nama])`, `@@index([jenisId])` untuk optimasi search/filter

### Store
- `id` (cuid), `nama`, `alamat`, `keterangan`, `createdAt`
- Index: `@@index([nama])` untuk optimasi search

### Transaction
- `id` (cuid), `itemId`, `storeId`, `type` (MASUK/KELUAR/REJECT), `jumlah`, `hargaSatuan` (snapshot), `totalHarga`, `keterangan`, `tanggal`, `createdAt`

### Seed Data
- **3 JenisItem**: Hardware, Alat Tulis, Elektronik
- **2 Toko**: Toko Malioboro, Toko Kotabaru
- **3 Item**: Baut M8 (Hardware, Rp 500/pcs), Kertas HVS A4 (Alat Tulis, Rp 45.000/rim), Tinta Printer Hitam (Elektronik, Rp 25.000/botol)
- **11 Transaksi**: kombinasi MASUK, KELUAR, REJECT per toko

## Backend API Endpoints

### JenisItem
| Method | Path | Deskripsi |
|--------|------|-----------|
| GET | /api/jenis | List semua jenis (orderBy nama asc, include itemCount) |
| GET | /api/jenis/:id | Detail jenis |
| POST | /api/jenis | Tambah jenis baru (nama required, case-insensitive unique) |
| PUT | /api/jenis/:id | Update nama jenis |
| DELETE | /api/jenis/:id | Hapus jenis (error 409 jika dipakai item) |

### Stores
| Method | Path | Deskripsi |
|--------|------|-----------|
| GET | /api/stores | List semua toko (query: `q` search, `page`, `limit`) |
| POST | /api/stores | Tambah toko baru |
| PUT | /api/stores/:id | Update data toko |
| GET | /api/stores/:id | Detail toko + stok semua item (query: `bulan`, `tahun`) |

### Items
| Method | Path | Deskripsi |
|--------|------|-----------|
| GET | /api/items | List semua item (query: `q` search, `jenisId` filter, `page`, `limit`) |
| GET | /api/items/:id | Detail item (include jenis relation) |
| POST | /api/items | Tambah item baru (jenisId optional) |
| PUT | /api/items/:id | Update data item (jenisId optional) |

### Transactions
| Method | Path | Deskripsi |
|--------|------|-----------|
| GET | /api/transactions | List transaksi (filter: storeId, itemId, type, bulan, tahun, startDate, endDate) |
| GET | /api/transactions/:id | Detail transaksi |
| POST | /api/transactions | Catat transaksi (validasi stok untuk KELUAR/REJECT, menggunakan bulan dari tanggal transaksi) |
| GET | /api/transactions/stok/:storeId/:itemId | Sisa stok specific item-store (query: `bulan`, `tahun`) |

### Dashboard
| Method | Path | Deskripsi |
|--------|------|-----------|
| GET | /api/dashboard/summary | Ringkasan: totalItem, totalToko, totalJenis, totalTransaksi, totalNilaiStok, storeSummary, jenisSummary, bulan, tahun (query: `bulan`, `tahun`) |
| GET | /api/dashboard/stok | Matrix stok (itemId × storeId, include jenisId, jenisNama, bulan, tahun) (query: `bulan`, `tahun`) |

### Health
| Method | Path | Deskripsi |
|--------|------|-----------|
| GET | /health | Health check |

### Error Codes
- `400` — Validation error (field required, invalid value)
- `404` — Resource not found
- `409` — Conflict (duplicate name, jenis in use by items)

## Backend Files

### src/lib/prisma.ts
Singleton PrismaClient untuk semua query database.

### src/lib/stok.ts
Fungsi kalkulasi stok per periode bulan:
- `getSisaStok(itemId, storeId, bulan?, tahun?)` — hitung sisa stok satu kombinasi dalam periode tertentu
- `getSisaStokByStore(storeId, bulan?, tahun?)` — semua item di satu toko dalam periode tertentu
- `getAllSisaStok(bulan?, tahun?)` — semua kombinasi item × store dalam periode tertentu
- `getTotalNilaiStok(bulan?, tahun?)` — total nilai stok keseluruhan dalam periode tertentu

### src/middleware/errorHandler.ts
- `AppError` class untuk custom errors
- `errorHandler` middleware
- `catchAsync` wrapper untuk async routes

## Progress Status
- ✅ Phase 0: Project Setup
- ✅ Phase 1: Database Schema
- ✅ Phase 2: Backend API
- ✅ Phase 3: Frontend Core
- ✅ Phase 4: Frontend Pages
- ✅ Phase 5: Polish & Error Handling
- ✅ Phase 6: Jenis Item + Search Functionality
- ✅ Phase 7: Fitur Periode Bulan

## Project Complete 🎉
Semua phase sudah selesai. Sistem inventory siap digunakan.

## Frontend Files

### src/lib/api.ts
Typed API client dengan:
- `jenisApi` — CRUD jenis item
- `storeApi` — CRUD toko (dengan search params, bulan/tahun filter)
- `itemApi` — CRUD item (dengan search, filter jenisId, pagination)
- `transactionApi` — transaksi + get stok (dengan bulan/tahun filter)
- `dashboardApi` — summary & stok matrix (dengan bulan/tahun filter)
- `formatRupiah()`, `formatDate()`, `formatMonthName()`, `getCurrentMonthYear()` — utility functions
- Types: `JenisItem`, `JenisSummary`, `PaginatedResponse<T>`

### src/hooks/useDebounce.ts
Custom hook untuk debouncing value (default 300ms).

### src/components/Layout.tsx
Layout responsive dengan:
- Sidebar navigation (desktop)
- Mobile header dengan hamburger menu
- Mobile bottom navigation
- 7 route: `/`, `/toko`, `/toko/:id`, `/barang`, `/jenis`, `/transaksi`, `/stok`

### src/components/ConfirmDialog.tsx
Reusable confirmation dialog untuk aksi penting (KELUAR/REJECT).

### src/components/SearchInput.tsx
Search input dengan built-in debounce dan clear button.

### src/components/FormSelect.tsx
Wrapper untuk react-select dengan styling konsisten (searchable, clearable, loading state).

### src/components/EmptyState.tsx
Reusable empty state component untuk hasil search kosong.

### src/components/MonthPicker.tsx
Dropdown pilih bulan + tahun (default: bulan ini):
- Reusable — dipakai di Dashboard, Detail Toko, Transaksi, Stok
- Format label: "Januari 2025", "Februari 2025", dst
- Tampilkan 12 bulan terakhir sebagai opsi
- Props: `bulan`, `tahun`, `onChange(bulan, tahun)`, `className?`

### src/pages/*.tsx
7 halaman lengkap dengan UI:
- `Dashboard.tsx` — Summary cards + MonthPicker + tabel per jenis + tabel per toko + search
- `TokoList.tsx` — Modal form tambah/edit + tabel daftar toko + search
- `TokoDetail.tsx` — Header toko + MonthPicker + tabel stok dengan badge warna + riwayat transaksi
- `BarangList.tsx` — Modal form dengan FormSelect jenis + tabel daftar item + search + quick add jenis
- `JenisList.tsx` — Modal form tambah/edit + tabel daftar jenis + search + delete dengan itemCount
- `Transaksi.tsx` — MonthPicker + form dengan FormSelect (toko, item) + preview + validasi stok + tabel riwayat
- `Stok.tsx` — MonthPicker + matrix tabel stok (item × toko) dengan highlight + search

## Code Style
- Bahasa komentar dan variabel: Bahasa Indonesia (nama domain), English (technical)
- TypeScript strict mode di backend
- Gunakan async/await, bukan .then()
- API response format: `{ data, message, error }`
- Prisma untuk semua query DB — jangan raw SQL kecuali diminta

## Aturan UI Feedback
- Gunakan `react-hot-toast` untuk semua feedback aksi user
- Pasang `<Toaster />` sekali di root `App.tsx`
- Pola penggunaan wajib konsisten:
  - Sukses → `toast.success('Transaksi berhasil disimpan')`
  - Error API → `toast.error(error.message ?? 'Terjadi kesalahan')`
  - Loading async → `toast.promise(apiFn(), { loading: 'Menyimpan...', success: 'Berhasil', error: 'Gagal' })`
- Jangan pakai `alert()` atau `window.confirm()` — ganti dengan toast + dialog komponen
- Jangan langsung coding sebelum plan dikonfirmasi
- Setiap endpoint baru: buat route → service → test manual via curl
- Kalkulasi sisa stok dan nilai stok dilakukan di backend (bukan frontend)
- Selalu run `npx prisma generate` setelah ubah schema
- Jangan pakai `Float` untuk kolom harga — selalu `Decimal(15, 2)`
- Validasi stok tidak minus wajib ada di route KELUAR dan REJECT
- Semua halaman wajib responsive — gunakan Tailwind breakpoint `sm`, `md`, `lg` secara konsisten; jangan hardcode width dalam px untuk layout utama