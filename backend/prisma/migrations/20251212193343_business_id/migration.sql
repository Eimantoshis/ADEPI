/*
  Warnings:

  - You are about to drop the column `ownerId` on the `Business` table. All the data in the column will be lost.
  - You are about to drop the column `employerBusinessId` on the `User` table. All the data in the column will be lost.
  - Added the required column `owner` to the `Business` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "Business" DROP CONSTRAINT "Business_ownerId_fkey";

-- DropForeignKey
ALTER TABLE "User" DROP CONSTRAINT "User_employerBusinessId_fkey";

-- AlterTable
ALTER TABLE "Business" DROP COLUMN "ownerId",
ADD COLUMN     "owner" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "User" DROP COLUMN "employerBusinessId",
ADD COLUMN     "businessId" TEXT;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE SET NULL ON UPDATE CASCADE;
