-- CreateEnum
CREATE TYPE "account_status" AS ENUM ('active', 'suspended');

-- CreateEnum
CREATE TYPE "application_status" AS ENUM ('pending_review', 'under_review', 'correction_requested', 'approved', 'rejected');

-- CreateEnum
CREATE TYPE "vehicle_type" AS ENUM ('jeepney', 'bus', 'uv_express');

-- CreateEnum
CREATE TYPE "license_type" AS ENUM ('professional', 'non_professional');

-- CreateEnum
CREATE TYPE "document_type" AS ENUM ('profile_photo', 'drivers_license_front', 'drivers_license_back', 'nbi_clearance', 'or_cr', 'ltfrb_franchise', 'insurance');

-- CreateEnum
CREATE TYPE "document_status" AS ENUM ('pending_verification', 'verified', 'invalid', 'correction_required');

-- CreateEnum
CREATE TYPE "correction_target_type" AS ENUM ('field', 'document');

-- CreateEnum
CREATE TYPE "application_event_type" AS ENUM ('submitted', 'review_started', 'document_verified', 'document_invalidated', 'document_correction_requested', 'checklist_updated', 'note_added', 'corrections_requested', 'resubmitted', 'approved', 'rejected');

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "status" "account_status" NOT NULL DEFAULT 'active';

-- CreateTable
CREATE TABLE "driver_applications" (
    "id" UUID NOT NULL,
    "number" SERIAL NOT NULL,
    "driver_id" UUID NOT NULL,
    "status" "application_status" NOT NULL DEFAULT 'pending_review',
    "address" TEXT NOT NULL,
    "license_number" TEXT NOT NULL,
    "license_type" "license_type" NOT NULL,
    "license_expiry" DATE NOT NULL,
    "vehicle_type" "vehicle_type" NOT NULL,
    "plate_number" TEXT NOT NULL,
    "vehicle_make" TEXT NOT NULL,
    "vehicle_model" TEXT NOT NULL,
    "vehicle_year" INTEGER,
    "vehicle_color" TEXT,
    "passenger_capacity" INTEGER NOT NULL,
    "preferred_route" TEXT,
    "submitted_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "review_started_at" TIMESTAMPTZ(3),
    "decided_at" TIMESTAMPTZ(3),
    "decided_by_id" UUID,
    "decision_reason" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "driver_applications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "application_documents" (
    "id" UUID NOT NULL,
    "application_id" UUID NOT NULL,
    "type" "document_type" NOT NULL,
    "storage_key" TEXT NOT NULL,
    "file_name" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "status" "document_status" NOT NULL DEFAULT 'pending_verification',
    "status_reason" TEXT,
    "reviewed_by_id" UUID,
    "reviewed_at" TIMESTAMPTZ(3),
    "uploaded_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "application_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "application_checks" (
    "application_id" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "checked" BOOLEAN NOT NULL,
    "updated_by_id" UUID NOT NULL,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "application_checks_pkey" PRIMARY KEY ("application_id","key")
);

-- CreateTable
CREATE TABLE "application_notes" (
    "id" UUID NOT NULL,
    "application_id" UUID NOT NULL,
    "author_id" UUID NOT NULL,
    "body" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "application_notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "application_corrections" (
    "id" UUID NOT NULL,
    "application_id" UUID NOT NULL,
    "target_type" "correction_target_type" NOT NULL,
    "target" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "requested_by_id" UUID NOT NULL,
    "requested_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolved_at" TIMESTAMPTZ(3),

    CONSTRAINT "application_corrections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "application_events" (
    "id" UUID NOT NULL,
    "application_id" UUID NOT NULL,
    "actor_id" UUID,
    "type" "application_event_type" NOT NULL,
    "message" TEXT,
    "metadata" JSONB,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "application_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "driver_applications_number_key" ON "driver_applications"("number");

-- CreateIndex
CREATE INDEX "driver_applications_status_submitted_at_idx" ON "driver_applications"("status", "submitted_at");

-- CreateIndex
CREATE INDEX "driver_applications_driver_id_idx" ON "driver_applications"("driver_id");

-- CreateIndex
CREATE INDEX "driver_applications_plate_number_idx" ON "driver_applications"("plate_number");

-- CreateIndex
CREATE UNIQUE INDEX "application_documents_application_id_type_key" ON "application_documents"("application_id", "type");

-- CreateIndex
CREATE INDEX "application_notes_application_id_created_at_idx" ON "application_notes"("application_id", "created_at");

-- CreateIndex
CREATE INDEX "application_corrections_application_id_resolved_at_idx" ON "application_corrections"("application_id", "resolved_at");

-- CreateIndex
CREATE INDEX "application_events_application_id_created_at_idx" ON "application_events"("application_id", "created_at");

-- AddForeignKey
ALTER TABLE "driver_applications" ADD CONSTRAINT "driver_applications_driver_id_fkey" FOREIGN KEY ("driver_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "driver_applications" ADD CONSTRAINT "driver_applications_decided_by_id_fkey" FOREIGN KEY ("decided_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "application_documents" ADD CONSTRAINT "application_documents_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "driver_applications"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "application_documents" ADD CONSTRAINT "application_documents_reviewed_by_id_fkey" FOREIGN KEY ("reviewed_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "application_checks" ADD CONSTRAINT "application_checks_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "driver_applications"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "application_checks" ADD CONSTRAINT "application_checks_updated_by_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "application_notes" ADD CONSTRAINT "application_notes_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "driver_applications"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "application_notes" ADD CONSTRAINT "application_notes_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "application_corrections" ADD CONSTRAINT "application_corrections_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "driver_applications"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "application_corrections" ADD CONSTRAINT "application_corrections_requested_by_id_fkey" FOREIGN KEY ("requested_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "application_events" ADD CONSTRAINT "application_events_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "driver_applications"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "application_events" ADD CONSTRAINT "application_events_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


CREATE FUNCTION "prevent_application_event_changes"() RETURNS trigger AS $$
BEGIN
    RAISE EXCEPTION 'application_events is append-only';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "application_events_append_only"
    BEFORE UPDATE OR DELETE ON "application_events"
    FOR EACH ROW EXECUTE FUNCTION "prevent_application_event_changes"();
