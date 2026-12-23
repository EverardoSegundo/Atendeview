/*
  Warnings:

  - You are about to drop the column `funnel` on the `Deal` table. All the data in the column will be lost.
  - You are about to drop the column `stageId` on the `Deal` table. All the data in the column will be lost.
  - You are about to drop the column `title` on the `Deal` table. All the data in the column will be lost.
  - You are about to drop the `DealStageHistory` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `FunnelStage` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `pipeline` to the `Deal` table without a default value. This is not possible if the table is not empty.
  - Added the required column `stage` to the `Deal` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `Deal` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "Pipeline" AS ENUM ('RENTAL', 'SALE', 'LAND', 'ACQUISITION');

-- DropForeignKey
ALTER TABLE "Deal" DROP CONSTRAINT "Deal_stageId_fkey";

-- DropForeignKey
ALTER TABLE "Deal" DROP CONSTRAINT "Deal_teamId_fkey";

-- DropForeignKey
ALTER TABLE "DealStageHistory" DROP CONSTRAINT "DealStageHistory_dealId_fkey";

-- DropForeignKey
ALTER TABLE "DealStageHistory" DROP CONSTRAINT "DealStageHistory_fromStageId_fkey";

-- DropForeignKey
ALTER TABLE "DealStageHistory" DROP CONSTRAINT "DealStageHistory_toStageId_fkey";

-- DropIndex
DROP INDEX "Deal_agentId_status_idx";

-- DropIndex
DROP INDEX "Deal_funnel_status_stageId_idx";

-- DropIndex
DROP INDEX "Deal_lastActivityAt_idx";

-- DropIndex
DROP INDEX "Deal_teamId_status_idx";

-- AlterTable
ALTER TABLE "Deal" DROP COLUMN "funnel",
DROP COLUMN "stageId",
DROP COLUMN "title",
ADD COLUMN     "pipeline" "Pipeline" NOT NULL,
ADD COLUMN     "stage" TEXT NOT NULL,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL;

-- DropTable
DROP TABLE "DealStageHistory";

-- DropTable
DROP TABLE "FunnelStage";

-- DropEnum
DROP TYPE "FunnelType";

-- CreateTable
CREATE TABLE "DealHistory" (
    "id" TEXT NOT NULL,
    "dealId" TEXT NOT NULL,
    "fromStage" TEXT,
    "toStage" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DealHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Task" (
    "id" TEXT NOT NULL,
    "dealId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "done" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Task_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DealHistory_dealId_idx" ON "DealHistory"("dealId");

-- CreateIndex
CREATE INDEX "Task_dealId_done_idx" ON "Task"("dealId", "done");

-- CreateIndex
CREATE INDEX "Deal_pipeline_status_idx" ON "Deal"("pipeline", "status");

-- CreateIndex
CREATE INDEX "Deal_agentId_idx" ON "Deal"("agentId");

-- CreateIndex
CREATE INDEX "Deal_teamId_idx" ON "Deal"("teamId");

-- AddForeignKey
ALTER TABLE "DealHistory" ADD CONSTRAINT "DealHistory_dealId_fkey" FOREIGN KEY ("dealId") REFERENCES "Deal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_dealId_fkey" FOREIGN KEY ("dealId") REFERENCES "Deal"("id") ON DELETE CASCADE ON UPDATE CASCADE;
