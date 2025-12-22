-- DropForeignKey
ALTER TABLE "Order" DROP CONSTRAINT "Order_placeId_fkey";

-- AlterTable
ALTER TABLE "Order" ALTER COLUMN "placeId" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_placeId_fkey" FOREIGN KEY ("placeId") REFERENCES "Place"("id") ON DELETE SET NULL ON UPDATE CASCADE;
