/*
  Warnings:

  - Added the required column `sector` to the `Business` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "BusinessSector" AS ENUM ('CATERING', 'BEAUTY');

-- AlterTable
ALTER TABLE "Business" ADD COLUMN     "sector" "BusinessSector" NOT NULL;

-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "performedById" TEXT;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_performedById_fkey" FOREIGN KEY ("performedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
