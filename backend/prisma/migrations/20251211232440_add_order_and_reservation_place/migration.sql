/*
  Warnings:

  - You are about to drop the `_PlaceToReservation` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `placeId` to the `Order` table without a default value. This is not possible if the table is not empty.
  - Added the required column `placeId` to the `Reservation` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "_PlaceToReservation" DROP CONSTRAINT "_PlaceToReservation_A_fkey";

-- DropForeignKey
ALTER TABLE "_PlaceToReservation" DROP CONSTRAINT "_PlaceToReservation_B_fkey";

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "placeId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "Reservation" ADD COLUMN     "placeId" TEXT NOT NULL;

-- DropTable
DROP TABLE "_PlaceToReservation";

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_placeId_fkey" FOREIGN KEY ("placeId") REFERENCES "Place"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reservation" ADD CONSTRAINT "Reservation_placeId_fkey" FOREIGN KEY ("placeId") REFERENCES "Place"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
