import { PrismaClient, TransactionType } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  // Clear existing data
  await prisma.transaction.deleteMany()
  await prisma.item.deleteMany()
  await prisma.store.deleteMany()
  await prisma.jenisItem.deleteMany()

  // Create 3 JenisItem
  const jenisHardware = await prisma.jenisItem.create({
    data: { nama: 'Hardware' },
  })

  const jenisAlatTulis = await prisma.jenisItem.create({
    data: { nama: 'Alat Tulis' },
  })

  const jenisElektronik = await prisma.jenisItem.create({
    data: { nama: 'Elektronik' },
  })

  // Create 2 stores
  const store1 = await prisma.store.create({
    data: {
      nama: 'Toko Malioboro',
      alamat: 'Jl. Malioboro No. 1, Yogyakarta',
      keterangan: 'Toko pusat di area wisata',
    },
  })

  const store2 = await prisma.store.create({
    data: {
      nama: 'Toko Kotabaru',
      alamat: 'Jl. Kotabaru No. 15, Yogyakarta',
      keterangan: 'Toko cabang di area perumahan',
    },
  })

  // Create 3 items with different prices, linked to JenisItem
  const item1 = await prisma.item.create({
    data: {
      nama: 'Baut M8',
      satuan: 'pcs',
      hargaSatuan: 500,
      keterangan: 'Baut ukuran 8mm',
      jenisId: jenisHardware.id,
    },
  })

  const item2 = await prisma.item.create({
    data: {
      nama: 'Kertas HVS A4',
      satuan: 'rim',
      hargaSatuan: 45000,
      keterangan: 'Kertas HVS 70gsm',
      jenisId: jenisAlatTulis.id,
    },
  })

  const item3 = await prisma.item.create({
    data: {
      nama: 'Tinta Printer Hitam',
      satuan: 'botol',
      hargaSatuan: 25000,
      keterangan: 'Tinta refill 100ml',
      jenisId: jenisElektronik.id,
    },
  })

  // Create transactions for store 1 (Toko Malioboro)
  // MASUK transactions
  await prisma.transaction.create({
    data: {
      itemId: item1.id,
      storeId: store1.id,
      type: TransactionType.MASUK,
      jumlah: 100,
      hargaSatuan: item1.hargaSatuan,
      totalHarga: 100 * Number(item1.hargaSatuan),
      keterangan: 'Stok awal baut',
    },
  })

  await prisma.transaction.create({
    data: {
      itemId: item2.id,
      storeId: store1.id,
      type: TransactionType.MASUK,
      jumlah: 20,
      hargaSatuan: item2.hargaSatuan,
      totalHarga: 20 * Number(item2.hargaSatuan),
      keterangan: 'Stok awal kertas',
    },
  })

  await prisma.transaction.create({
    data: {
      itemId: item3.id,
      storeId: store1.id,
      type: TransactionType.MASUK,
      jumlah: 10,
      hargaSatuan: item3.hargaSatuan,
      totalHarga: 10 * Number(item3.hargaSatuan),
      keterangan: 'Stok awal tinta',
    },
  })

  // KELUAR transactions for store 1
  await prisma.transaction.create({
    data: {
      itemId: item1.id,
      storeId: store1.id,
      type: TransactionType.KELUAR,
      jumlah: 25,
      hargaSatuan: item1.hargaSatuan,
      totalHarga: 25 * Number(item1.hargaSatuan),
      keterangan: 'Penjualan ke customer A',
    },
  })

  await prisma.transaction.create({
    data: {
      itemId: item2.id,
      storeId: store1.id,
      type: TransactionType.KELUAR,
      jumlah: 5,
      hargaSatuan: item2.hargaSatuan,
      totalHarga: 5 * Number(item2.hargaSatuan),
      keterangan: 'Penjualan ke kantor X',
    },
  })

  // REJECT transaction for store 1
  await prisma.transaction.create({
    data: {
      itemId: item3.id,
      storeId: store1.id,
      type: TransactionType.REJECT,
      jumlah: 2,
      hargaSatuan: item3.hargaSatuan,
      totalHarga: 2 * Number(item3.hargaSatuan),
      keterangan: 'Tinta kedaluwarsa',
    },
  })

  // Create transactions for store 2 (Toko Kotabaru)
  // MASUK transactions
  await prisma.transaction.create({
    data: {
      itemId: item1.id,
      storeId: store2.id,
      type: TransactionType.MASUK,
      jumlah: 50,
      hargaSatuan: item1.hargaSatuan,
      totalHarga: 50 * Number(item1.hargaSatuan),
      keterangan: 'Stok awal baut cabang',
    },
  })

  await prisma.transaction.create({
    data: {
      itemId: item2.id,
      storeId: store2.id,
      type: TransactionType.MASUK,
      jumlah: 15,
      hargaSatuan: item2.hargaSatuan,
      totalHarga: 15 * Number(item2.hargaSatuan),
      keterangan: 'Stok awal kertas cabang',
    },
  })

  await prisma.transaction.create({
    data: {
      itemId: item3.id,
      storeId: store2.id,
      type: TransactionType.MASUK,
      jumlah: 8,
      hargaSatuan: item3.hargaSatuan,
      totalHarga: 8 * Number(item3.hargaSatuan),
      keterangan: 'Stok awal tinta cabang',
    },
  })

  // KELUAR transactions for store 2
  await prisma.transaction.create({
    data: {
      itemId: item1.id,
      storeId: store2.id,
      type: TransactionType.KELUAR,
      jumlah: 10,
      hargaSatuan: item1.hargaSatuan,
      totalHarga: 10 * Number(item1.hargaSatuan),
      keterangan: 'Penjualan ke customer B',
    },
  })

  await prisma.transaction.create({
    data: {
      itemId: item3.id,
      storeId: store2.id,
      type: TransactionType.KELUAR,
      jumlah: 3,
      hargaSatuan: item3.hargaSatuan,
      totalHarga: 3 * Number(item3.hargaSatuan),
      keterangan: 'Penjualan ke sekolah Y',
    },
  })

  console.log('Seed data created successfully!')
  console.log('\nSummary:')
  console.log(`JenisItem: ${await prisma.jenisItem.count()} (Hardware, Alat Tulis, Elektronik)`)
  console.log(`Stores: ${await prisma.store.count()} (${store1.nama}, ${store2.nama})`)
  console.log(`Items: ${await prisma.item.count()} (${item1.nama}, ${item2.nama}, ${item3.nama})`)
  console.log(`Transactions: ${await prisma.transaction.count()}`)

  // Calculate sisa stok per store
  console.log('\nSisa Stok per Toko:')

  for (const store of [store1, store2]) {
    console.log(`\n${store.nama}:`)
    for (const item of [item1, item2, item3]) {
      const masuk = await prisma.transaction.aggregate({
        where: { itemId: item.id, storeId: store.id, type: TransactionType.MASUK },
        _sum: { jumlah: true },
      })
      const keluar = await prisma.transaction.aggregate({
        where: { itemId: item.id, storeId: store.id, type: TransactionType.KELUAR },
        _sum: { jumlah: true },
      })
      const reject = await prisma.transaction.aggregate({
        where: { itemId: item.id, storeId: store.id, type: TransactionType.REJECT },
        _sum: { jumlah: true },
      })
      const sisa = (masuk._sum.jumlah ?? 0) - (keluar._sum.jumlah ?? 0) - (reject._sum.jumlah ?? 0)
      console.log(`  ${item.nama}: ${sisa} ${item.satuan}`)
    }
  }
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })