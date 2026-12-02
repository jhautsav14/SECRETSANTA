-- AlterTable
ALTER TABLE "Event" ADD COLUMN     "joinCodeEncrypted" TEXT;

-- AlterTable
ALTER TABLE "Participant" ADD COLUMN     "lastLat" DOUBLE PRECISION,
ADD COLUMN     "lastLng" DOUBLE PRECISION,
ADD COLUMN     "locationUpdatedAt" TIMESTAMP(3),
ADD COLUMN     "shareLocation" BOOLEAN NOT NULL DEFAULT false;
