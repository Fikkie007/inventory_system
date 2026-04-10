-- AlterTable
ALTER TABLE "Item" ADD COLUMN     "jenisId" TEXT;

-- CreateTable
CREATE TABLE "JenisItem" (
    "id" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JenisItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "JenisItem_nama_key" ON "JenisItem"("nama");

-- CreateIndex
CREATE INDEX "Item_nama_idx" ON "Item"("nama");

-- CreateIndex
CREATE INDEX "Item_jenisId_idx" ON "Item"("jenisId");

-- CreateIndex
CREATE INDEX "Store_nama_idx" ON "Store"("nama");

-- AddForeignKey
ALTER TABLE "Item" ADD CONSTRAINT "Item_jenisId_fkey" FOREIGN KEY ("jenisId") REFERENCES "JenisItem"("id") ON DELETE SET NULL ON UPDATE CASCADE;
