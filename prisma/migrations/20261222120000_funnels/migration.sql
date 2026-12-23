CREATE TYPE "FunnelType" AS ENUM ('RENTAL', 'PROPERTY_SALE', 'LAND_SALE', 'ACQUISITION');
CREATE TYPE "DealStatus" AS ENUM ('OPEN', 'WON', 'LOST');

CREATE TABLE "FunnelStage" (
  "id" TEXT NOT NULL,
  "funnel" "FunnelType" NOT NULL,
  "name" TEXT NOT NULL,
  "position" INTEGER NOT NULL,
  CONSTRAINT "FunnelStage_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Deal" (
  "id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "funnel" "FunnelType" NOT NULL,
  "status" "DealStatus" NOT NULL DEFAULT 'OPEN',
  "lostReason" TEXT,
  "customerId" TEXT NOT NULL,
  "agentId" TEXT NOT NULL,
  "teamId" TEXT,
  "stageId" TEXT NOT NULL,
  "lastActivityAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Deal_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "DealStageHistory" (
  "id" TEXT NOT NULL,
  "dealId" TEXT NOT NULL,
  "fromStageId" TEXT,
  "toStageId" TEXT NOT NULL,
  "changedById" TEXT NOT NULL,
  "changedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "note" TEXT,
  CONSTRAINT "DealStageHistory_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "FunnelStage_funnel_position_key" ON "FunnelStage"("funnel", "position");
CREATE UNIQUE INDEX "FunnelStage_funnel_name_key" ON "FunnelStage"("funnel", "name");
CREATE INDEX "Deal_funnel_status_stageId_idx" ON "Deal"("funnel", "status", "stageId");
CREATE INDEX "Deal_agentId_status_idx" ON "Deal"("agentId", "status");
CREATE INDEX "Deal_teamId_status_idx" ON "Deal"("teamId", "status");
CREATE INDEX "Deal_lastActivityAt_idx" ON "Deal"("lastActivityAt");
CREATE INDEX "DealStageHistory_dealId_changedAt_idx" ON "DealStageHistory"("dealId", "changedAt");
ALTER TABLE "Deal" ADD CONSTRAINT "Deal_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Deal" ADD CONSTRAINT "Deal_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Deal" ADD CONSTRAINT "Deal_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Deal" ADD CONSTRAINT "Deal_stageId_fkey" FOREIGN KEY ("stageId") REFERENCES "FunnelStage"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "DealStageHistory" ADD CONSTRAINT "DealStageHistory_dealId_fkey" FOREIGN KEY ("dealId") REFERENCES "Deal"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DealStageHistory" ADD CONSTRAINT "DealStageHistory_fromStageId_fkey" FOREIGN KEY ("fromStageId") REFERENCES "FunnelStage"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "DealStageHistory" ADD CONSTRAINT "DealStageHistory_toStageId_fkey" FOREIGN KEY ("toStageId") REFERENCES "FunnelStage"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
