-- AlterEnum
ALTER TYPE "document_type" ADD VALUE 'vehicle_model';

-- AlterEnum
ALTER TYPE "notification_type" ADD VALUE 'vehicle_model_submitted';
ALTER TYPE "notification_type" ADD VALUE 'vehicle_model_reviewed';

-- AlterTable
ALTER TABLE "vehicles" ADD COLUMN     "active_model_id" UUID;

-- CreateTable
CREATE TABLE "vehicle_models" (
    "id" UUID NOT NULL,
    "vehicle_id" UUID NOT NULL,
    "storage_key" TEXT NOT NULL,
    "file_name" TEXT NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "status" "document_status" NOT NULL DEFAULT 'pending_verification',
    "status_reason" TEXT,
    "reviewed_by_id" UUID,
    "reviewed_at" TIMESTAMPTZ(3),
    "uploaded_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "vehicle_models_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "vehicle_models_vehicle_id_uploaded_at_idx" ON "vehicle_models"("vehicle_id", "uploaded_at");

-- CreateIndex
CREATE UNIQUE INDEX "vehicles_active_model_id_key" ON "vehicles"("active_model_id");

-- AddForeignKey
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_active_model_id_fkey" FOREIGN KEY ("active_model_id") REFERENCES "vehicle_models"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vehicle_models" ADD CONSTRAINT "vehicle_models_vehicle_id_fkey" FOREIGN KEY ("vehicle_id") REFERENCES "vehicles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vehicle_models" ADD CONSTRAINT "vehicle_models_reviewed_by_id_fkey" FOREIGN KEY ("reviewed_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
