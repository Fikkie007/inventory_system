# Inventory System

Sistem inventory berbasis web untuk pencatatan stok per toko.

## Tech Stack

- **Frontend**: React + Vite + TailwindCSS v4
- **Backend**: Express.js + Prisma
- **Database**: PostgreSQL

## Domain Overview

Setiap **Toko** mencatat stok secara independen. Tidak ada gudang pusat.

Tiga jenis transaksi per toko:
- **MASUK** — barang masuk ke toko
- **KELUAR** — barang keluar dari toko (terjual/dipakai)
- **REJECT** — barang rusak/cacat di toko

**Sisa Stok per Toko** = `SUM(MASUK) - SUM(KELUAR) - SUM(REJECT)` per item dalam periode bulan tertentu.

## Features

- Dashboard ringkasan stok per jenis dan per toko
- Manajemen Toko (CRUD)
- Manajemen Barang (CRUD)
- Manajemen Jenis Item (CRUD)
- Transaksi MASUK, KELUAR, REJECT
- Filter periode bulan untuk stok dan transaksi
- Validasi stok tidak minus untuk KELUAR/REJECT
- Responsive UI (desktop & mobile)

## Project Structure

```
inventory-system/
├── frontend/          # React + Vite + TailwindCSS
│   ├── src/
│   │   ├── pages/     # Dashboard, Toko, Barang, Jenis, Transaksi, Stok
│   │   ├── components/
│   │   ├── hooks/
│   │   └── lib/       # API client
│   └── .env           # VITE_API_URL
├── backend/           # Express.js + Prisma
│   ├── src/
│   │   ├── routes/    # API endpoints
│   │   ├── lib/       # Prisma client, stok calculation
│   │   └── middleware/
│   └── prisma/        # Schema, migrations, seed
│   └── .env           # DATABASE_URL, JWT_SECRET, PORT
└── CLAUDE.md          # Project instructions
```

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL

### Setup Database

```bash
# Create PostgreSQL database
createdb inventory_dev
```

### Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Setup environment
cp .env.example .env  # Or create .env with:
# DATABASE_URL=postgresql://postgres:postgres@localhost:5432/inventory_dev
# JWT_SECRET=your-secret-key
# PORT=3001

# Run migrations
npx prisma migrate dev

# Generate Prisma client
npx prisma generate

# Seed data (2 toko, 3 item, 11 transaksi)
npm run seed

# Start server
npm run dev
```

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Setup environment
cp .env.example .env  # Or create .env with:
# VITE_API_URL=http://localhost:3001

# Start dev server
npm run dev
```

### Access Application

- Frontend: http://localhost:5173
- Backend API: http://localhost:3001
- Prisma Studio: `npx prisma studio` (database GUI)

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | /api/dashboard/summary | Dashboard summary |
| GET | /api/dashboard/stok | Stok matrix |
| GET | /api/stores | List toko |
| GET | /api/stores/:id | Detail toko + stok |
| POST | /api/stores | Tambah toko |
| PUT | /api/stores/:id | Update toko |
| GET | /api/items | List barang |
| POST | /api/items | Tambah barang |
| PUT | /api/items/:id | Update barang |
| GET | /api/jenis | List jenis |
| POST | /api/jenis | Tambah jenis |
| PUT | /api/jenis/:id | Update jenis |
| DELETE | /api/jenis/:id | Hapus jenis |
| GET | /api/transactions | List transaksi |
| POST | /api/transactions | Catat transaksi |
| GET | /api/transactions/stok/:storeId/:itemId | Sisa stok |

## Database Models

- **JenisItem**: Kategori barang (Hardware, Alat Tulis, Elektronik)
- **Item**: Barang dengan harga satuan
- **Store**: Toko dengan alamat
- **Transaction**: MASUK/KELUAR/REJECT per toko per item per bulan

## License

MIT