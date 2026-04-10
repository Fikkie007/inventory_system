# PLAN.md — Inventory System MVP

> Gunakan file ini sebagai panduan eksekusi di Claude Code CLI.
> Setiap fase harus selesai dan diverifikasi sebelum lanjut ke fase berikutnya.
> Prompt ke Claude: "Kerjakan Phase X dari PLAN.md. Jangan mulai phase berikutnya."

---

## Phase 0 — Project Setup ✅ COMPLETED
**Tujuan**: Scaffold struktur folder dan install semua dependency.

### Tasks
- [x] Init repo: `git init inventory-system`
- [x] Buat struktur folder sesuai CLAUDE.md
- [x] Init backend: `npm init`, install `express`, `prisma`, `@prisma/client`, `typescript`, `ts-node`, `dotenv`, `cors`, `bcryptjs`, `jsonwebtoken`
- [x] Init frontend: `npm create vite@latest frontend -- --template react-ts`, install `@tailwindcss/vite`, `tailwindcss@4`, `axios`, `react-router-dom`, `@tanstack/react-table`, `imask`, `react-imask`, `react-hot-toast`
- [x] Buat `.env` dan `.env.example` di backend (DATABASE_URL, JWT_SECRET, PORT) dan frontend (VITE_API_URL)

### Verifikasi
```bash
# Pastikan PostgreSQL lokal berjalan, lalu buat database:
createdb inventory_dev

cd backend && npm run dev     # harus jalan di port 3001
cd frontend && npm run dev    # harus jalan di port 5173
```

---

## Phase 1 — Database Schema ✅ COMPLETED
**Tujuan**: Definisikan schema Prisma dan jalankan migrasi pertama.

### Schema (`backend/prisma/schema.prisma`)
```prisma
model Item {
  id           String        @id @default(cuid())
  nama         String
  satuan       String        // pcs, kg, liter, box, dll
  hargaSatuan  Decimal       @default(0) @db.Decimal(15, 2)
  keterangan   String?
  createdAt    DateTime      @default(now())
  transactions Transaction[]
}

model Store {
  id           String        @id @default(cuid())
  nama         String
  alamat       String?
  keterangan   String?
  createdAt    DateTime      @default(now())
  transactions Transaction[]
}

model Transaction {
  id          String          @id @default(cuid())
  itemId      String
  item        Item            @relation(fields: [itemId], references: [id])
  storeId     String
  store       Store           @relation(fields: [storeId], references: [id])
  type        TransactionType // MASUK | KELUAR | REJECT
  jumlah      Int
  hargaSatuan Decimal         @db.Decimal(15, 2) // snapshot harga saat transaksi
  totalHarga  Decimal         @db.Decimal(15, 2) // jumlah * hargaSatuan
  keterangan  String?
  tanggal     DateTime        @default(now())
  createdAt   DateTime        @default(now())
}

enum TransactionType {
  MASUK
  KELUAR
  REJECT
}
```

> Tidak ada gudang pusat. Setiap transaksi wajib terikat ke satu `Store`.
> Sisa stok dihitung per `(itemId, storeId)`.

### Tasks
- [x] Tulis schema di `prisma/schema.prisma`
- [x] Jalankan `npx prisma migrate dev --name init`
- [x] Jalankan `npx prisma generate`
- [x] Seed data dummy: 2 toko, 3 item dengan harga berbeda, masing-masing toko punya transaksi MASUK dan KELUAR

### Seed Data Summary
- **2 Toko**: Toko Malioboro, Toko Kotabaru
- **3 Item**: Baut M8 (500/pcs), Kertas HVS A4 (45000/rim), Tinta Printer Hitam (25000/botol)
- **11 Transaksi**: MASUK, KELUAR, dan REJECT untuk masing-masing toko

### Sisa Stok per Toko (hasil seed):
```
Toko Malioboro:
  - Baut M8: 75 pcs
  - Kertas HVS A4: 15 rim
  - Tinta Printer Hitam: 8 botol

Toko Kotabaru:
  - Baut M8: 40 pcs
  - Kertas HVS A4: 15 rim
  - Tinta Printer Hitam: 5 botol
```

### Verifikasi
```bash
npx prisma studio   # cek tabel Store, Item, Transaction terbentuk
```

---

## Phase 2 — Backend API ✅ COMPLETED
**Tujuan**: Buat REST API untuk semua operasi CRUD.

### Endpoints

#### Stores
| Method | Path | Deskripsi |
|--------|------|-----------|
| GET | /api/stores | List semua toko |
| POST | /api/stores | Tambah toko baru (nama, alamat, keterangan) |
| PUT | /api/stores/:id | Update data toko |
| GET | /api/stores/:id | Detail toko + ringkasan stok semua item di toko ini |

#### Items
| Method | Path | Deskripsi |
|--------|------|-----------|
| GET | /api/items | List semua item (master data + harga) |
| POST | /api/items | Tambah item baru (nama, satuan, hargaSatuan) |
| PUT | /api/items/:id | Update data item termasuk harga |

#### Transactions
| Method | Path | Deskripsi |
|--------|------|-----------|
| POST | /api/transactions | Catat transaksi — `storeId` selalu wajib |
| GET | /api/transactions | List transaksi (filter: storeId, itemId, type, tanggal) |
| GET | /api/transactions/:id | Detail transaksi |
| GET | /api/transactions/stok/:storeId/:itemId | Sisa stok specific item-store |

#### Dashboard
| Method | Path | Deskripsi |
|--------|------|-----------|
| GET | /api/dashboard/summary | Ringkasan global: total item, total toko, total nilai stok |
| GET | /api/dashboard/stok | Sisa stok semua item di semua toko (matrix itemId × storeId) |

### Tasks
- [x] Buat `src/routes/stores.ts`
- [x] Buat `src/routes/items.ts`
- [x] Buat `src/routes/transactions.ts` — include validasi stok + auto `totalHarga`
- [x] Buat `src/routes/dashboard.ts`
- [x] Buat `src/lib/stok.ts` — fungsi `getSisaStok(itemId, storeId)` yang dipakai bersama
- [x] Buat `src/lib/prisma.ts` — singleton Prisma client
- [x] Buat `src/middleware/errorHandler.ts`
- [x] Daftarkan semua route di `src/app.ts`

### Verifikasi Completed
```bash
# Health check
curl http://localhost:3001/health
# Response: {"status":"ok","message":"Inventory API is running"}

# List stores
curl http://localhost:3001/api/stores
# Response: 2 stores (Toko Malioboro, Toko Kotabaru)

# List items
curl http://localhost:3001/api/items
# Response: 3 items (Baut M8, Kertas HVS A4, Tinta Printer Hitam)

# Dashboard summary
curl http://localhost:3001/api/dashboard/summary
# Response: totalItem=3, totalToko=2, totalTransaksi=12, totalNilaiStok=1727500

# Stok matrix
curl http://localhost:3001/api/dashboard/stok
# Response: matrix with all item-store combinations

# Test stok validation - KELUAR > sisa stok (should fail)
curl -X POST http://localhost:3001/api/transactions -H "Content-Type: application/json" \
  -d '{"itemId":"...","storeId":"...","type":"KELUAR","jumlah":999}'
# Response: {"error":"Stok tidak cukup. Sisa stok di toko ini: 65 pcs"}

# Test valid KELUAR transaction (should succeed)
curl -X POST http://localhost:3001/api/transactions -H "Content-Type: application/json" \
  -d '{"itemId":"...","storeId":"...","type":"KELUAR","jumlah":10}'
# Response: transaction created successfully
```
  -d '{"itemId":"...","storeId":"...","type":"KELUAR","jumlah":20}'

# Keluar melebihi stok (harus ditolak dengan error)
curl -X POST http://localhost:3001/api/transactions -H "Content-Type: application/json" \
  -d '{"itemId":"...","storeId":"...","type":"KELUAR","jumlah":999}'

curl http://localhost:3001/api/dashboard/stok
```

---

## Phase 3 — Frontend Core ✅ COMPLETED
**Tujuan**: Buat layout, routing, dan API client.

### Tasks
- [x] Setup `react-router-dom` dengan 6 halaman:
  - `/` → Dashboard global
  - `/toko` → Manajemen daftar toko
  - `/toko/:id` → Detail toko (stok + riwayat transaksi toko ini)
  - `/barang` → Manajemen master item + harga
  - `/transaksi` → Form catat transaksi + tabel riwayat (semua toko)
  - `/stok` → Tabel sisa stok semua item × semua toko
- [x] Buat `src/lib/api.ts` — wrapper axios dengan typed API functions
- [x] Buat layout component: Sidebar navigasi, Header, responsive (mobile bottom nav)
- [x] Setup TailwindCSS v4 (via @tailwindcss/vite plugin)

### Files Created
```
frontend/src/
├── components/
│   └── Layout.tsx      # Sidebar, Header, Mobile bottom nav
├── lib/
│   └── api.ts          # Axios + typed API functions + utilities
└── pages/
    ├── Dashboard.tsx
    ├── TokoList.tsx
    ├── TokoDetail.tsx
    ├── BarangList.tsx
    ├── Transaksi.tsx
    └── Stok.tsx
```

### Verifikasi
```bash
# Start frontend
cd frontend && npm run dev

# Akses semua route di browser:
# - http://localhost:5173/
# - http://localhost:5173/toko
# - http://localhost:5173/toko/<id>
# - http://localhost:5173/barang
# - http://localhost:5173/transaksi
# - http://localhost:5173/stok
```

---

## Phase 4 — Frontend Pages ✅ COMPLETED
**Tujuan**: Implementasi UI semua halaman.

### Dashboard (`/`)
- [x] Summary card: Total Toko, Total Item, Total Transaksi, Total Nilai Stok
- [x] Tabel ringkasan per toko dengan link ke detail

### Manajemen Toko (`/toko`)
- [x] Form modal tambah/edit toko
- [x] Tabel daftar toko dengan aksi Edit dan Detail

### Detail Toko (`/toko/:id`)
- [x] Header: nama toko, alamat, keterangan
- [x] Total nilai stok toko
- [x] Tabel stok dengan badge warna (hijau >10, kuning 1-10, merah 0)
- [x] Tabel riwayat transaksi dengan filter type

### Manajemen Barang (`/barang`)
- [x] Form modal tambah/edit item dengan preview harga
- [x] Tabel daftar item dengan harga satuan

### Catat Transaksi (`/transaksi`)
- [x] Form modal: pilih toko, item, tipe, jumlah, keterangan
- [x] Preview otomatis: harga satuan + total harga
- [x] Live sisa stok untuk KELUAR/REJECT
- [x] Validasi stok di frontend sebelum submit
- [x] Tabel riwayat semua transaksi

### Ringkasan Stok (`/stok`)
- [x] Tabel matrix: baris = item, kolom = toko
- [x] Highlight merah untuk stok 0, kuning untuk 1-10
- [x] Total stok dan nilai per item
- [x] Summary card per toko

### Files Updated
```
frontend/src/pages/
├── Dashboard.tsx    # Summary cards + store table
├── TokoList.tsx     # Form modal + table
├── TokoDetail.tsx   # Stok + transaction history
├── BarangList.tsx   # Form modal + table
├── Transaksi.tsx    # Form + preview + history
└── Stok.tsx         # Matrix table + summary
```

### Verifikasi
```bash
cd frontend && npm run dev

# Test setiap halaman:
# - / → Dashboard dengan summary cards
# - /toko → Tambah/edit toko
# - /toko/<id> → Detail toko dengan stok badge
# - /barang → Tambah/edit barang
# - /transaksi → Catat transaksi (test KELUAR melebihi stok)
# - /stok → Matrix stok dengan highlight
```

---

## Phase 5 — Polish & Error Handling ✅ COMPLETED
**Tujuan**: UX yang solid sebelum deploy.

### Tasks
- [x] Loading state di semua fetch (spinner)
- [x] Error message yang jelas jika API gagal (react-hot-toast)
- [x] Validasi form: field required, jumlah > 0
- [x] Konfirmasi dialog sebelum transaksi KELUAR/REJECT (ConfirmDialog component)
- [x] Filter tanggal dan tipe di tabel transaksi
- [x] Responsive layout:
  - Sidebar → bottom navigation di mobile
  - Tabel scrollable horizontal di mobile
  - Form modal full-width di mobile
  - Tap target min 44px untuk semua tombol

### Files Created/Updated
```
frontend/src/components/
└── ConfirmDialog.tsx    # Reusable confirmation dialog

frontend/src/pages/
├── Transaksi.tsx        # Added: confirm dialog, date filter, store filter
└── TokoDetail.tsx       # Added: date filter
```

### Verifikasi
```bash
cd frontend && npm run build  # Should build without errors

# Test di browser:
# 1. Submit form kosong → toast error
# 2. KELUAR melebihi stok → ditolak + confirm dialog
# 3. Filter tanggal di Transaksi dan TokoDetail
# 4. Resize browser ke 375px → layout responsive
```

---

## Phase 6 — Add Jenis Field + Search Functionality ✅ COMPLETED
**Tujuan**: Tambahkan master table JenisItem, relasi ke Item, dan fitur search di semua tabel. Upgrade semua dropdown ke react-select.

### Tasks

#### 6.0 Pre-requisites — Reusable Components
- [x] Buat `frontend/src/components/SearchInput.tsx`:
  - Input dengan 300ms debounce built-in
  - Clear button (×) di dalam input
  - Props: `placeholder`, `value`, `onChange`, `debounceMs` (default 300)
  - Return debounced value via `onChange`
- [x] Buat `frontend/src/components/FormSelect.tsx`:
  - Wrapper untuk react-select dengan styling konsisten
  - Props: `options`, `value`, `onChange`, `placeholder`, `error`, `isClearable`, `isSearchable`, `isLoading`
  - Focus ring match Tailwind theme (ring-blue-500)
  - Error state dengan border red-500 dan error message
  - Loading spinner built-in
- [x] Buat `frontend/src/hooks/useDebounce.ts`:
  - Custom hook: `useDebounce(value, delay)` returns debounced value
- [x] Buat `frontend/src/components/EmptyState.tsx`:
  - Komponen reusable untuk hasil kosong
  - Props: `message`, `icon` (optional)
  - Contoh: "Tidak ditemukan barang dengan nama 'xxx'"

#### 6.1 Database Schema
- [x] Tambah model `JenisItem` di `backend/prisma/schema.prisma`
- [x] Tambah field `jenisId String?`, relasi, dan **index untuk search** di model Item
- [x] Tambah **index untuk search** di model Store
- [x] Jalankan `npx prisma migrate dev --name add_jenis_item_table`
- [x] Jalankan `npx prisma generate`
- [x] Update seed data di `backend/prisma/seed.ts`:
  - Buat 3 JenisItem: "Hardware", "Alat Tulis", "Elektronik"
  - Link item ke jenis: Baut M8 → Hardware, Kertas HVS → Alat Tulis, Tinta Printer → Elektronik

#### 6.2 Backend API — JenisItem CRUD
- [x] Buat `backend/src/routes/jenis.ts`:
  - GET / — list semua jenis (orderBy nama asc), include `itemCount`
  - GET /:id — detail satu jenis (include items count)
  - POST / — tambah jenis baru (validasi: nama required, case-insensitive unique)
  - PUT /:id — update nama jenis
  - DELETE /:id — hapus jenis (cek apakah ada item yang pakai)
- [x] Daftarkan route di `backend/src/app.ts`: `app.use('/api/jenis', jenisRoutes)`

#### 6.3 Backend API — Items & Stores Search
- [x] Update `backend/src/routes/items.ts`:
  - GET / — include jenis relation, query param `q`, `jenisId`, `page`, `limit`
  - GET /:id — include jenis relation
  - POST / — tambah `jenisId` ke create payload (optional)
  - PUT /:id — tambah `jenisId` ke update payload (optional)
- [x] Update `backend/src/routes/stores.ts`:
  - GET / — query param `q` untuk search by nama, pagination
- [x] Update `backend/src/routes/dashboard.ts`:
  - GET /summary — tambah field `totalJenis` dan `jenisSummary`

#### 6.4 Frontend Types & API Client
- [x] Update `frontend/src/lib/api.ts`:
  - Tambah interface `JenisItem`, `JenisSummary`, `CreateJenisInput`, `UpdateJenisInput`, `PaginatedResponse<T>`
  - Tambah `jenisApi` dengan CRUD methods
  - Update interface `Item`: tambah `jenisId` dan `jenis`
  - Update `itemApi.list()` dan `storeApi.list()` dengan params
  - Update `DashboardSummary`: tambah `totalJenis` dan `jenisSummary`

#### 6.5 Install react-select
- [x] Install dependency: `cd frontend && npm install react-select`

#### 6.6 Frontend — Manajemen Jenis
- [x] Buat halaman baru `frontend/src/pages/JenisList.tsx`
- [x] Tambah route `/jenis` di `frontend/src/App.tsx`
- [x] Tambah menu "Jenis Item" di `frontend/src/components/Layout.tsx`

#### 6.7 Frontend Forms — BarangList dengan react-select
- [x] Update `frontend/src/pages/BarangList.tsx`:
  - FormSelect untuk dropdown Jenis (searchable, clearable)
  - Tombol "+ Tambah Jenis" untuk quick add
  - Kolom "Jenis" di tabel
  - SearchInput untuk search barang
  - EmptyState component

#### 6.8 Upgrade Semua Dropdown ke FormSelect
- [x] Update `frontend/src/pages/Transaksi.tsx`:
  - FormSelect untuk dropdown Toko dan Item

#### 6.9 Frontend Search — BarangList
- [x] SearchInput component dengan debounce 300ms
- [x] Derived state dengan useMemo untuk filtering
- [x] EmptyState component

#### 6.10 Frontend Search — TokoList
- [x] SearchInput component
- [x] Derived state dengan useMemo
- [x] EmptyState component

#### 6.11 Frontend — Dashboard Rekap Jenis
- [x] Update `frontend/src/pages/Dashboard.tsx`:
  - Summary card "Total Jenis"
  - Tabel "Ringkasan per Jenis" dengan search
  - SearchInput di tabel "Ringkasan per Toko"

#### 6.12 Frontend Search — Dashboard Tables
- [x] Search di tabel "Ringkasan per Toko"
- [x] Search di tabel "Ringkasan per Jenis"
- [x] EmptyState untuk hasil kosong

#### 6.13 Frontend Search — Stok Matrix
- [x] SearchInput di atas matrix table
- [x] Derived state: filter matrix by itemNama
- [x] EmptyState component

#### 6.14 Documentation
- [x] Update `CLAUDE.md` dengan semua perubahan Phase 6

---

## Phase 7 — Fitur Periode Bulan ✅ COMPLETED

**Tujuan**: Stok dihitung per bulan. Setiap bulan stok mulai dari 0. Riwayat transaksi tetap bisa dilihat dengan filter bulan/tahun.

### Konsep
- Tidak ada model Periode terpisah — cukup filter `tanggal` di tabel `Transaction`
- Sisa stok bulan tertentu = `SUM(MASUK) - SUM(KELUAR) - SUM(REJECT)` dalam rentang bulan tersebut per `(itemId, storeId)`
- Bulan aktif = bulan saat ini (default), bisa diganti via filter
- Tidak ada mekanisme "tutup bulan" manual — reset otomatis karena filter per bulan

### 7.1 — Backend: Filter Periode ✅ COMPLETED

Tidak ada perubahan schema. Cukup update logika kalkulasi stok.

#### Update `src/lib/stok.ts`
```typescript
// Tambah parameter bulan & tahun (default: bulan ini)
async function getSisaStok(
  itemId: string,
  storeId: string,
  bulan: number = new Date().getMonth() + 1,
  tahun: number = new Date().getFullYear()
) {
  const start = new Date(tahun, bulan - 1, 1)          // awal bulan
  const end   = new Date(tahun, bulan, 1)               // awal bulan berikutnya
  const where = { itemId, storeId, tanggal: { gte: start, lt: end } }

  const [masuk, keluar, reject] = await Promise.all([
    prisma.transaction.aggregate({ where: { ...where, type: 'MASUK'  }, _sum: { jumlah: true } }),
    prisma.transaction.aggregate({ where: { ...where, type: 'KELUAR' }, _sum: { jumlah: true } }),
    prisma.transaction.aggregate({ where: { ...where, type: 'REJECT' }, _sum: { jumlah: true } }),
  ])
  return (masuk._sum.jumlah ?? 0) - (keluar._sum.jumlah ?? 0) - (reject._sum.jumlah ?? 0)
}
```

#### Update Endpoints
| Method | Path | Deskripsi |
|--------|------|-----------|
| GET | /api/transactions | Tambah filter `bulan` dan `tahun` (default: bulan ini) |
| GET | /api/dashboard/summary | Tambah query `bulan` dan `tahun` |
| GET | /api/dashboard/stok | Tambah query `bulan` dan `tahun` |
| GET | /api/stores/:id | Tambah query `bulan` dan `tahun` untuk stok per toko |
| GET | /api/transactions/stok/:storeId/:itemId | Tambah query `bulan` dan `tahun` |

#### Validasi Stok KELUAR/REJECT
- Sisa stok untuk validasi dihitung dari bulan yang sama dengan `tanggal` transaksi yang diinput

### Tasks
- [x] Update `src/lib/stok.ts` — semua fungsi terima parameter `bulan` dan `tahun`
- [x] Update `src/routes/transactions.ts` — filter by bulan/tahun, validasi stok gunakan bulan transaksi
- [x] Update `src/routes/dashboard.ts` — terima query `bulan` & `tahun`
- [x] Update `src/routes/stores.ts` — stok detail toko terima query `bulan` & `tahun`

### Verifikasi Completed
```bash
# Stok bulan ini (default)
curl http://localhost:3001/api/dashboard/stok

# Stok bulan spesifik
curl "http://localhost:3001/api/dashboard/stok?bulan=1&tahun=2025"

# Transaksi bulan ini
curl http://localhost:3001/api/transactions

# Transaksi bulan spesifik
curl "http://localhost:3001/api/transactions?bulan=1&tahun=2025"

# Sisa stok item-store bulan spesifik
curl "http://localhost:3001/api/transactions/stok/<storeId>/<itemId>?bulan=1&tahun=2025"
```

---

### 7.2 — Frontend: Filter Bulan ✅ COMPLETED

#### Komponen Baru: `MonthPicker` ✅ CREATED
- Dropdown pilih bulan + tahun (default: bulan ini)
- Reusable — dipakai di Dashboard, Detail Toko, Transaksi, Stok
- Format label: "Januari 2025", "Februari 2025", dst
- Tampilkan 12 bulan terakhir sebagai opsi

#### Halaman Update ✅ COMPLETED

**Dashboard (`/`)** ✅
- [x] Tambah `MonthPicker` di header (default: bulan ini)
- [x] Semua summary card dan tabel menggunakan bulan yang dipilih
- [x] Label periode aktif tampil di bawah header: "Menampilkan data: Januari 2025"

**Detail Toko (`/toko/:id`)** ✅
- [x] Tambah `MonthPicker` di header toko
- [x] Tabel stok dan riwayat transaksi filter sesuai bulan dipilih

**Transaksi (`/transaksi`)** ✅
- [x] Tambah `MonthPicker` untuk filter tabel riwayat
- [x] Form input transaksi tetap menggunakan field `tanggal` bebas (tidak terkunci ke bulan filter)
- [x] Info bulan aktif tampil di atas tabel riwayat

**Stok Matrix (`/stok`)** ✅
- [x] Tambah `MonthPicker` di header
- [x] Matrix stok filter sesuai bulan dipilih

### Tasks
- [x] Buat `src/components/MonthPicker.tsx`
- [x] Update `src/lib/api.ts` — semua fungsi yang relevan terima param `bulan` dan `tahun`
- [x] Update `Dashboard.tsx` — tambah MonthPicker, pass bulan ke API calls
- [x] Update `TokoDetail.tsx` — tambah MonthPicker, pass bulan ke API calls
- [x] Update `Transaksi.tsx` — tambah MonthPicker untuk filter riwayat
- [x] Update `Stok.tsx` — tambah MonthPicker, pass bulan ke API calls

### Verifikasi Completed
- Default buka halaman → data bulan ini tampil
- Ganti MonthPicker ke bulan lalu → data berubah sesuai bulan
- Form transaksi tetap bisa input dengan tanggal bebas
- Stok matrix bulan berbeda menampilkan angka berbeda

---

### 7.3 — Update CLAUDE.md ✅ COMPLETED
- [x] Tambah aturan periode: stok dihitung per bulan via filter `tanggal`
- [x] Update `src/lib/stok.ts` — dokumentasikan parameter `bulan` dan `tahun`
- [x] Tambah komponen `MonthPicker` ke Frontend Files

---

## Cara Pakai di Claude Code CLI

```bash
# Mulai session baru, taruh CLAUDE.md dan PLAN.md di root project:
claude

# Prompt yang direkomendasikan per phase:
"Baca CLAUDE.md dan PLAN.md terlebih dahulu.
Kerjakan Phase 0 dari PLAN.md.
Jangan lanjut ke phase berikutnya sampai saya konfirmasi.
Setelah selesai, tunjukkan perintah verifikasi yang perlu saya jalankan."
```

### Tips
- Gunakan `/clear` setiap ganti phase untuk reset context
- Jika Claude off-track, tekan `Esc Esc` atau `/rewind`
- Untuk debugging, paste screenshot error ke Claude
- Gunakan `ultrathink` jika butuh reasoning mendalam di bagian yang rumit