/*
  Warnings:

  - You are about to drop the column `placeId` on the `Reservation` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "Reservation" DROP CONSTRAINT "Reservation_placeId_fkey";

-- AlterTable
ALTER TABLE "Reservation" DROP COLUMN "placeId";

-- CreateTable
CREATE TABLE "_PlaceToReservation" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_PlaceToReservation_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "_PlaceToReservation_B_index" ON "_PlaceToReservation"("B");

-- AddForeignKey
ALTER TABLE "_PlaceToReservation" ADD CONSTRAINT "_PlaceToReservation_A_fkey" FOREIGN KEY ("A") REFERENCES "Place"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_PlaceToReservation" ADD CONSTRAINT "_PlaceToReservation_B_fkey" FOREIGN KEY ("B") REFERENCES "Reservation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
